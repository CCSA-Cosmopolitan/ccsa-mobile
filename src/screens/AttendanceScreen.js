import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import { auth } from "../services/firebase";
import API_CONFIG from "../config/api";
import brand from "../theme/brand";
import { resolveAttendancePlace } from "../utils/attendanceLocation";

const labels = {
  check_in: "Check In",
  lunch_start: "Start Lunch",
  lunch_end: "End Lunch",
  check_out: "Check Out",
};

const actionColors = {
  check_in: brand.colors.primary,
  lunch_start: "#d97706",
  lunch_end: "#0284c7",
  check_out: "#dc2626",
};

const actionIcons = {
  check_in: "log-in-outline",
  lunch_start: "cafe-outline",
  lunch_end: "play-circle-outline",
  check_out: "log-out-outline",
};

async function getFreshGpsFix() {
  const first = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.BestForNavigation,
  });
  const ageMs = Math.abs(Date.now() - (first.timestamp || Date.now()));
  if (ageMs <= 60000) return first;
  // Stale cached fix on Android — request one fresh high-accuracy fix
  return new Promise((resolve, reject) => {
    let sub = null;
    let settled = false;
    const timeout = setTimeout(() => {
      settled = true;
      if (sub) sub.remove();
      resolve(first);
    }, 10000);
    Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: 0,
      },
      (loc) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        if (sub) sub.remove();
        resolve(loc);
      },
    )
      .then((s) => {
        sub = s;
        if (settled) sub.remove();
      })
      .catch((err) => {
        clearTimeout(timeout);
        settled = true;
        reject(err);
      });
  });
}

export default function AttendanceScreen() {
  const [data, setData] = useState(null);
  const [fence, setFence] = useState("");
  const [posting, setPosting] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);

  const key = () =>
    `@fims_attendance_pending_${auth.currentUser?.uid || "signed-out"}`;

  const request = async (method = "GET", body) => {
    const user = auth.currentUser;
    if (!user) throw Error("Sign in to record attendance.");
    const c = new AbortController();
    const timer = setTimeout(() => c.abort(), 25000);
    try {
      const r = await fetch(API_CONFIG.BASE_URL + "/api/mobile/attendance", {
        method,
        headers: {
          Authorization: `Bearer ${await user.getIdToken()}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: c.signal,
      });
      const v = await r.json().catch(() => ({}));
      if (auth.currentUser?.uid !== user.uid)
        throw Error("Account changed. Reopen attendance.");
      if (!r.ok) throw Error(v.error || "Attendance could not be confirmed.");
      return v;
    } catch (e) {
      if (e.name === "AbortError") {
        throw Error(
          "Attendance confirmation timed out. Retry the saved request; it will not create a duplicate.",
        );
      }
      throw e;
    } finally {
      clearTimeout(timer);
    }
  };

  const load = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else if (!data) setLoading(true);
    setError("");
    try {
      const d = await request();
      setData(d);
      setFence((f) =>
        (d.fences || []).some((x) => x.id === f)
          ? f
          : d.last && d.last.type !== "check_out"
            ? d.last.geofenceId
            : d.fences?.[0]?.id || "",
      );
      setPosting((p) =>
        d.last && d.last.type !== "check_out"
          ? d.last.fenceSnapshot?.posting?.assignmentId || ""
          : (d.postings || []).some((x) => x.assignmentId === p)
            ? p
            : d.postings?.[0]?.assignmentId || "",
      );
      const stored = await AsyncStorage.getItem(key());
      setPending(stored ? JSON.parse(stored) : null);
    } catch (e) {
      setError(
        e.message ||
          "Could not load attendance. An internet connection is required.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, []),
  );

  const send = async (body) => {
    await request("POST", body);
    await AsyncStorage.removeItem(key());
    setPending(null);
    await load(false);
    Alert.alert(
      "Attendance Confirmed",
      `${labels[body.type]} recorded by FIMS.`,
    );
  };

  const punch = async (type) => {
    setBusy(true);
    setError("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        throw Error(
          "Allow location access to record your attendance location.",
        );
      }
      const user = auth.currentUser;
      if (!user) throw Error("Sign in again.");

      const gps = await getFreshGpsFix();
      if (auth.currentUser?.uid !== user.uid)
        throw Error("Account changed. Reopen attendance.");
      if (gps.coords.accuracy == null) {
        throw Error("GPS accuracy is unavailable. Move outdoors and retry.");
      }
      const place = await resolveAttendancePlace(
        Location.reverseGeocodeAsync,
        gps.coords,
      );
      if (auth.currentUser?.uid !== user.uid)
        throw Error("Account changed. Reopen attendance.");

      const body = {
        type,
        requestId: `att-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
        ...(data?.comparisonMode === "record-and-compare"
          ? { assignmentId: posting || null }
          : { geofenceId: fence }),
        location: {
          latitude: gps.coords.latitude,
          longitude: gps.coords.longitude,
          accuracy: gps.coords.accuracy,
          timestamp: new Date(gps.timestamp || Date.now()).toISOString(),
          mocked: !!gps.mocked,
          ...(place ? { place } : {}),
        },
      };

      await AsyncStorage.setItem(key(), JSON.stringify(body));
      setPending(body);
      await send(body);
    } catch (e) {
      setError(e.message || "Attendance was not confirmed.");
    } finally {
      setBusy(false);
    }
  };

  const renderButton = (
    label,
    fn,
    disabled = false,
    color = brand.colors.primary,
    iconName,
  ) => (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled || busy}
      onPress={fn}
      activeOpacity={0.85}
      style={{
        paddingVertical: 14,
        paddingHorizontal: 16,
        borderRadius: 12,
        backgroundColor: disabled || busy ? "#94a3b8" : color,
        marginTop: 10,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
      }}
    >
      {iconName ? <Ionicons name={iconName} size={18} color="#ffffff" /> : null}
      <Text style={{ color: "#ffffff", fontWeight: "700", fontSize: 15 }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  const isCheckedIn = data?.last && data.last.type !== "check_out";

  return (
    <ScrollView
      contentContainerStyle={{
        padding: 16,
        paddingBottom: 36,
        gap: 14,
        backgroundColor: brand.colors.background || "#f8fafc",
        flexGrow: 1,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load(true)}
          colors={[brand.colors.primary]}
        />
      }
    >
      {/* Header Banner */}
      <View
        style={{
          backgroundColor: brand.colors.primary,
          borderRadius: 16,
          padding: 18,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: "rgba(255,255,255,0.75)",
                fontSize: 12,
                fontWeight: "700",
                letterSpacing: 0.8,
              }}
            >
              ATTENDANCE & LOCATION
            </Text>
            <Text
              style={{
                color: "#ffffff",
                fontSize: 22,
                fontWeight: "800",
                marginTop: 2,
              }}
            >
              Field Attendance
            </Text>
          </View>
          <View
            style={{
              backgroundColor: isCheckedIn
                ? "rgba(34,197,94,0.22)"
                : "rgba(255,255,255,0.16)",
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
            }}
          >
            <Text style={{ color: "#ffffff", fontSize: 12, fontWeight: "700" }}>
              {isCheckedIn ? "On Duty" : "Off Duty"}
            </Text>
          </View>
        </View>
        <Text
          style={{
            color: "rgba(255,255,255,0.85)",
            fontSize: 13,
            marginTop: 8,
            lineHeight: 18,
          }}
        >
          Record check-in, lunch and check-out wherever you are. FIMS saves your
          location and compares it with your posting. Times use Africa/Lagos.
        </Text>
      </View>

      {data?.last?.fenceSnapshot?.version === 2 && (
        <LocationResult
          location={{
            label:
              data.last.fenceSnapshot.location?.label ||
              `${data.last.latitude.toFixed(5)}, ${data.last.longitude.toFixed(5)}`,
            accuracy: data.last.accuracy,
            comparison: data.last.fenceSnapshot.comparison,
          }}
        />
      )}

      {/* Error Alert */}
      {error ? (
        <View
          accessibilityRole="alert"
          style={{
            backgroundColor: "#fef2f2",
            borderWidth: 1,
            borderColor: "#fecaca",
            borderRadius: 12,
            padding: 12,
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 8,
          }}
        >
          <Ionicons
            name="alert-circle"
            size={18}
            color="#dc2626"
            style={{ marginTop: 1 }}
          />
          <Text
            style={{ color: "#991b1b", fontSize: 13, flex: 1, lineHeight: 18 }}
          >
            {error}
          </Text>
        </View>
      ) : null}

      {(loading || busy) && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            paddingVertical: 8,
          }}
        >
          <ActivityIndicator color={brand.colors.primary} />
          <Text style={{ color: "#475569", fontSize: 13, fontWeight: "600" }}>
            {busy
              ? "Capturing GPS & verifying with server..."
              : "Loading attendance status..."}
          </Text>
        </View>
      )}

      {/* Current Status Card */}
      <View
        style={{
          padding: 16,
          borderRadius: 14,
          backgroundColor: "#ffffff",
          borderWidth: 1,
          borderColor: "#e2e8f0",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: "#64748b",
                textTransform: "uppercase",
              }}
            >
              Current Status
            </Text>
            <Text
              style={{
                fontSize: 17,
                fontWeight: "700",
                color: brand.colors.text,
                marginTop: 4,
              }}
            >
              {data?.last
                ? `${labels[data.last.type] || data.last.type} confirmed`
                : "No confirmed attendance yet"}
            </Text>
            {data?.last && (
              <Text style={{ marginTop: 4, color: "#64748b", fontSize: 13 }}>
                {new Date(data.last.timestamp).toLocaleString("en-GB", {
                  timeZone: "Africa/Lagos",
                })}{" "}
                (WAT)
              </Text>
            )}
          </View>
          <TouchableOpacity
            onPress={() => load(true)}
            disabled={busy || refreshing}
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              backgroundColor: "#f1f5f9",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="refresh" size={18} color={brand.colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Pending Retry or Geofence Actions */}
      {pending ? (
        <View
          style={{
            padding: 16,
            backgroundColor: "#fffbeb",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: "#fde68a",
          }}
        >
          <Text style={{ fontWeight: "700", color: "#92400e", fontSize: 15 }}>
            Unconfirmed Request
          </Text>
          <Text
            style={{
              color: "#78350f",
              fontSize: 13,
              marginTop: 4,
              lineHeight: 18,
            }}
          >
            A saved {labels[pending.type]?.toLowerCase() || pending.type}{" "}
            request needs confirmation. Retry first to check whether the server
            received it.
          </Text>
          {renderButton(
            "Retry Saved Request",
            async () => {
              setBusy(true);
              try {
                await send(pending);
              } catch (e) {
                setError(e.message);
              } finally {
                setBusy(false);
              }
            },
            false,
            brand.colors.primary,
            "cloud-upload-outline",
          )}
          {renderButton(
            "Discard Unconfirmed Request",
            () =>
              Alert.alert(
                "Discard saved request?",
                "This clears only the request on this device. Refresh status before capturing another action.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Discard",
                    style: "destructive",
                    onPress: async () => {
                      await AsyncStorage.removeItem(key());
                      setPending(null);
                      await load(false);
                    },
                  },
                ],
              ),
            false,
            "#64748b",
            "trash-outline",
          )}
        </View>
      ) : (
        <View
          style={{
            padding: 16,
            backgroundColor: "#ffffff",
            borderRadius: 14,
            borderWidth: 1,
            borderColor: "#e2e8f0",
          }}
        >
          <Text
            style={{
              fontWeight: "700",
              fontSize: 15,
              color: brand.colors.text,
            }}
          >
            {data?.comparisonMode === "record-and-compare"
              ? "Your Posting"
              : "Assigned Geofences"}
          </Text>
          {data?.comparisonMode === "record-and-compare" && (
            <Text
              style={{
                color: "#64748b",
                fontSize: 13,
                lineHeight: 19,
                marginTop: 6,
              }}
            >
              Select the posting for this shift. Outside or unresolved locations
              are recorded and flagged for review.
            </Text>
          )}
          {data?.comparisonMode === "record-and-compare"
            ? data.postings?.map((p) => (
                <TouchableOpacity
                  key={p.assignmentId}
                  accessibilityRole="radio"
                  accessibilityState={{
                    checked: posting === p.assignmentId,
                    disabled: !!isCheckedIn,
                  }}
                  disabled={!!isCheckedIn}
                  onPress={() => setPosting(p.assignmentId)}
                  style={{
                    marginTop: 10,
                    padding: 14,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor:
                      posting === p.assignmentId
                        ? brand.colors.primary
                        : "#e2e8f0",
                    backgroundColor:
                      posting === p.assignmentId ? "#edf5f5" : "#ffffff",
                  }}
                >
                  <Text
                    style={{
                      color: brand.colors.text,
                      fontWeight: "700",
                      fontSize: 14,
                    }}
                  >
                    {posting === p.assignmentId ? "● " : ""}
                    {p.clusterTitle}
                  </Text>
                  <Text
                    style={{
                      color: "#64748b",
                      fontSize: 12,
                      lineHeight: 18,
                      marginTop: 4,
                    }}
                  >
                    {[
                      p.state,
                      p.lga,
                      p.ward,
                      p.pollingUnit,
                      p.locationDescription,
                    ]
                      .filter(Boolean)
                      .join(" / ") || "Posting area not recorded"}
                  </Text>
                </TouchableOpacity>
              ))
            : data?.fences?.map((f) => {
                const selected = fence === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    onPress={() => setFence(f.id)}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      borderWidth: 1.5,
                      borderColor: selected ? brand.colors.primary : "#e2e8f0",
                      backgroundColor: selected ? "#f0f7ff" : "#ffffff",
                      marginTop: 10,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Ionicons
                      name={selected ? "radio-button-on" : "radio-button-off"}
                      size={20}
                      color={selected ? brand.colors.primary : "#94a3b8"}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          color: brand.colors.text,
                          fontWeight: "700",
                          fontSize: 14,
                        }}
                      >
                        {f.name}
                      </Text>
                      <Text
                        style={{ color: "#64748b", fontSize: 12, marginTop: 2 }}
                      >
                        Radius {f.radiusMeters} m · Required GPS accuracy ≤{" "}
                        {f.maxAccuracyMeters} m
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

          {data &&
            (data.comparisonMode === "record-and-compare"
              ? !data.postings?.length
              : !data.fences?.length) && (
              <View
                style={{
                  marginTop: 10,
                  padding: 12,
                  borderRadius: 10,
                  backgroundColor: "#f8fafc",
                  borderWidth: 1,
                  borderColor: "#e2e8f0",
                }}
              >
                <Text
                  style={{ color: "#475569", fontSize: 13, lineHeight: 18 }}
                >
                  {data.comparisonMode === "record-and-compare"
                    ? "No active posting is recorded. You can still submit attendance; the posting comparison will be marked unavailable."
                    : "No geofence is configured for your current cluster posting. Ask your coordinator to update FIMS."}
                </Text>
              </View>
            )}

          {data?.actions?.length > 0 && (
            <View style={{ marginTop: 8 }}>
              {data.actions.map((type) => (
                <React.Fragment key={type}>
                  {renderButton(
                    labels[type] || type,
                    () => punch(type),
                    data.comparisonMode === "record-and-compare"
                      ? false
                      : !fence,
                    actionColors[type] || brand.colors.primary,
                    actionIcons[type],
                  )}
                </React.Fragment>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Recent Confirmed Shifts */}
      <Text
        style={{
          fontSize: 15,
          fontWeight: "700",
          color: brand.colors.text,
          marginTop: 4,
        }}
      >
        Recent Confirmed Shifts
      </Text>
      {!data?.sessions?.length ? (
        <View
          style={{
            padding: 20,
            borderRadius: 12,
            backgroundColor: "#ffffff",
            borderWidth: 1,
            borderColor: "#e2e8f0",
            alignItems: "center",
          }}
        >
          <Ionicons name="calendar-outline" size={28} color="#94a3b8" />
          <Text style={{ color: "#64748b", fontSize: 13, marginTop: 6 }}>
            No shift history yet
          </Text>
        </View>
      ) : (
        data.sessions
          .slice(-20)
          .reverse()
          .map((s) => (
            <View
              key={s.checkIn}
              style={{
                padding: 14,
                borderRadius: 12,
                backgroundColor: "#ffffff",
                borderWidth: 1,
                borderColor: "#e2e8f0",
                flexDirection: "column",
                alignItems: "stretch",
                justifyContent: "space-between",
              }}
            >
              <View>
                <Text
                  style={{
                    fontWeight: "700",
                    color: brand.colors.text,
                    fontSize: 14,
                  }}
                >
                  {s.date}
                </Text>
                <Text style={{ marginTop: 4, color: "#64748b", fontSize: 13 }}>
                  Work:{" "}
                  {s.workMinutes == null
                    ? "In progress"
                    : `${s.workMinutes} min`}{" "}
                  · Lunch: {s.lunchMinutes} min
                </Text>
              </View>
              {s.checkInLocation && (
                <View style={{ marginTop: 12 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: "#64748b",
                    }}
                  >
                    CHECK-IN LOCATION
                  </Text>
                  <LocationResult location={s.checkInLocation} compact />
                </View>
              )}
              {s.checkOutLocation && (
                <View style={{ marginTop: 12 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: "#64748b",
                    }}
                  >
                    CHECK-OUT LOCATION
                  </Text>
                  <LocationResult location={s.checkOutLocation} compact />
                </View>
              )}
              <View
                style={{
                  backgroundColor:
                    s.workMinutes == null ? "#eff6ff" : "#ecfdf5",
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color:
                      s.workMinutes == null ? brand.colors.primary : "#15803d",
                  }}
                >
                  {s.status}
                </Text>
              </View>
            </View>
          ))
      )}

      <Text style={{ fontSize: 12, color: "#64748b", lineHeight: 17 }}>
        GPS is captured only when you submit an attendance action.
        Device-resolved place names support approximate area comparisons. Exact
        distance checks need a configured reference radius. No continuous
        tracking.
      </Text>
    </ScrollView>
  );
}

function LocationResult({ location, compact = false }) {
  const c = location?.comparison;
  if (!c) return null;
  const tone =
    c.status === "within"
      ? { bg: "#ecfdf5", text: "#166534" }
      : c.status === "outside"
        ? { bg: "#fef2f2", text: "#991b1b" }
        : { bg: "#fffbeb", text: "#92400e" };
  return (
    <View
      style={{
        padding: compact ? 0 : 16,
        borderRadius: 14,
        backgroundColor: compact ? "transparent" : "#ffffff",
        ...(compact ? {} : { borderWidth: 1, borderColor: "#e2e8f0" }),
      }}
    >
      <View
        style={{
          flexDirection: "row",
          gap: 8,
          alignItems: "flex-start",
          marginTop: compact ? 8 : 0,
        }}
      >
        <Ionicons
          name="location-outline"
          size={18}
          color={brand.colors.primary}
        />
        <Text
          style={{
            flex: 1,
            fontSize: 14,
            fontWeight: "600",
            lineHeight: 20,
            color: brand.colors.text,
          }}
        >
          {location.label}
        </Text>
      </View>
      <View
        style={{
          alignSelf: "flex-start",
          backgroundColor: tone.bg,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 8,
          marginTop: 10,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: "700", color: tone.text }}>
          {c.label}
        </Text>
      </View>
      <Text
        style={{ marginTop: 8, fontSize: 12, color: "#64748b", lineHeight: 18 }}
      >
        GPS ±{Math.round(location.accuracy)} m
        {c.distanceMeters != null
          ? ` · ${c.distanceMeters} m from reference · radius ${c.radiusMeters} m`
          : ""}
      </Text>
      <Text
        style={{ marginTop: 6, fontSize: 12, color: "#64748b", lineHeight: 18 }}
      >
        {c.detail}
      </Text>
    </View>
  );
}
