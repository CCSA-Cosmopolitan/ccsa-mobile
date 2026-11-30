import { SafeAreaView } from '../../components/ui/SafeArea';
import { Button } from '../../components/ui/kit';
import { useFormDraft } from '../../hooks/useFormDraft';
import DraftBanner from '../../components/ui/DraftBanner';
import brand from '../../theme/brand';
import React, { useState } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, Switch, Platform, Modal, FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSurveyStore } from '../../store/surveyStore';
import type { SurveyQuestion, QuestionType } from '../../types/survey';

// ─── Individual question renderers ───────────────────────────────────────────

function TextQuestion({
  question,
  value,
  onChange,
}: {
  question: SurveyQuestion;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <TextInput
      style={{
        backgroundColor: brand.colors.offWhite, borderWidth: 1, borderColor: brand.colors.lightGray,
        borderRadius: 10, padding: 12, fontSize: 14, color: brand.colors.text, minHeight: 80,
        textAlignVertical: 'top',
      }}
      placeholder="Type your answer…"
      placeholderTextColor={brand.colors.gray}
      multiline
      value={value}
      onChangeText={onChange}
    />
  );
}

function NumberQuestion({
  question,
  value,
  onChange,
}: {
  question: SurveyQuestion;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <TextInput
      style={{
        backgroundColor: brand.colors.offWhite, borderWidth: 1, borderColor: brand.colors.lightGray,
        borderRadius: 10, padding: 12, fontSize: 14, color: brand.colors.text,
      }}
      placeholder="Enter a number…"
      placeholderTextColor={brand.colors.gray}
      keyboardType="numeric"
      value={value}
      onChangeText={onChange}
    />
  );
}

function DateQuestion({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const parseDate = (v: string) => {
    const match = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) return { year: parseInt(match[1]), month: parseInt(match[2]), day: parseInt(match[3]) };
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  };

  const parsed = parseDate(value);
  const [year, setYear] = useState(parsed.year);
  const [month, setMonth] = useState(parsed.month);
  const [day, setDay] = useState(parsed.day);
  const [picking, setPicking] = useState<'year' | 'month' | 'day' | null>(null);

  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const emit = (y: number, m: number, d: number) => {
    const dd = Math.min(d, new Date(y, m, 0).getDate());
    onChange(`${y}-${String(m).padStart(2,'0')}-${String(dd).padStart(2,'0')}`);
  };

  const Picker = ({ items, selected, onSelect }: { items: (number | string)[]; selected: number; onSelect: (v: number) => void }) => (
    <Modal transparent animationType="slide" visible>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' }}>
        <View style={{ backgroundColor: brand.colors.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: 380 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: brand.colors.infoSoft }}>
            <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={() => setPicking(null)}><Text style={{ color: brand.colors.darkGray, fontWeight: '600' }}>Cancel</Text></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={() => setPicking(null)}><Text style={{ color: brand.colors.primary, fontWeight: '700' }}>Done</Text></TouchableOpacity>
          </View>
          <FlatList
            data={items}
            keyExtractor={(i) => String(i)}
            renderItem={({ item }) => (
              <TouchableOpacity accessibilityRole="button" hitSlop={12}
                onPress={() => { onSelect(typeof item === 'string' ? months.indexOf(item as string) + 1 : item as number); setPicking(null); }}
                style={{ paddingHorizontal: 24, paddingVertical: 14, backgroundColor: (typeof item === 'string' ? months.indexOf(item as string) + 1 : item) === selected ? brand.colors.infoSoft : brand.colors.white }}
              >
                <Text style={{ fontSize: 15, color: (typeof item === 'string' ? months.indexOf(item as string) + 1 : item) === selected ? brand.colors.primary : brand.colors.text, fontWeight: (typeof item === 'string' ? months.indexOf(item as string) + 1 : item) === selected ? '700' : '400' }}>
                  {item}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  const DisplayBtn = ({ label, onPress }: { label: string; onPress: () => void }) => (
    <TouchableOpacity accessibilityRole="button" hitSlop={12}
      onPress={onPress}
      style={{ flex: 1, backgroundColor: brand.colors.offWhite, borderWidth: 1, borderColor: brand.colors.lightGray, borderRadius: 10, paddingVertical: 13, alignItems: 'center' }}
    >
      <Text style={{ fontSize: 14, color: brand.colors.text, fontWeight: '600' }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <DisplayBtn label={String(day).padStart(2, '0')} onPress={() => setPicking('day')} />
        <DisplayBtn label={months[month - 1]} onPress={() => setPicking('month')} />
        <DisplayBtn label={String(year)} onPress={() => setPicking('year')} />
      </View>
      {value ? (
        <Text style={{ fontSize: 13, color: brand.colors.gray, marginTop: 6 }}>Selected: {value}</Text>
      ) : (
        <Text style={{ fontSize: 13, color: brand.colors.gray, marginTop: 6 }}>Tap Day / Month / Year to select</Text>
      )}
      {picking === 'day'   && <Picker items={days}   selected={day}   onSelect={(v) => { setDay(v);   emit(year, month, v); }} />}
      {picking === 'month' && <Picker items={months} selected={month} onSelect={(v) => { setMonth(v); emit(year, v, day); }} />}
      {picking === 'year'  && <Picker items={years}  selected={year}  onSelect={(v) => { setYear(v);  emit(v, month, day); }} />}
    </View>
  );
}


function YesNoQuestion({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {['Yes', 'No'].map((opt) => (
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          key={opt}
          onPress={() => onChange(opt)}
          style={{
            flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center',
            borderWidth: 2,
            borderColor: value === opt ? brand.colors.primary : brand.colors.lightGray,
            backgroundColor: value === opt ? brand.colors.primary : brand.colors.white,
          }}
        >
          <Text style={{ fontWeight: '700', color: value === opt ? brand.colors.white : brand.colors.gray }}>
            {opt}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

function ChoiceQuestion({
  question,
  selectedIds,
  onToggle,
  multi,
}: {
  question: SurveyQuestion;
  selectedIds: string[];
  onToggle: (id: string) => void;
  multi: boolean;
}) {
  return (
    <View style={{ gap: 8 }}>
      {question.options.map((opt) => {
        const selected = selectedIds.includes(opt.id);
        return (
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            key={opt.id}
            onPress={() => onToggle(opt.id)}
            activeOpacity={0.8}
            style={{
              flexDirection: 'row', alignItems: 'center', padding: 14,
              borderRadius: 12, borderWidth: 2,
              borderColor: selected ? brand.colors.primary : brand.colors.lightGray,
              backgroundColor: selected ? brand.colors.infoSoft : brand.colors.white,
            }}
          >
            <View
              style={{
                width: 20, height: 20,
                borderRadius: multi ? 4 : 10,
                borderWidth: 2,
                borderColor: selected ? brand.colors.primary : brand.colors.lightGray,
                backgroundColor: selected ? brand.colors.primary : 'transparent',
                marginRight: 12, alignItems: 'center', justifyContent: 'center',
              }}
            >
              {selected && <Ionicons name="checkmark" size={12} color={brand.colors.white} />}
            </View>
            <Text style={{ fontSize: 14, color: brand.colors.text, flex: 1 }}>{opt.optionText}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── Main screen ─────────────────────────────────────────────────────────────

export default function QuestionnaireScreen({ navigation }: { navigation: any }) {
  const { selectedSurvey, selectedFarmer, answers, setAnswer } = useSurveyStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const draftName = selectedSurvey && selectedFarmer ? 'survey-' + selectedSurvey.id + '-' + selectedFarmer.id : '';
  const formDraft = useFormDraft(draftName, answers, (saved: any) => {
    selectedSurvey?.questions.forEach(question => { if (saved[question.id]) setAnswer(question.id, saved[question.id]); });
    setCurrentIndex(0);
  });

  if (!selectedSurvey || !selectedFarmer) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Text style={{ color: brand.colors.darkGray }}>Session expired. Please go back.</Text>
        <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={() => navigation.navigate('SurveyList')}>
          <Text style={{ color: brand.colors.primary, marginTop: 12, fontWeight: '600' }}>Back to surveys</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const questions = selectedSurvey.questions ?? [];
  const question = questions[currentIndex];

  if (!questions.length || !question) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 }}>
        <Text style={{ color: brand.colors.darkGray }}>This survey has no questions.</Text>
        <TouchableOpacity accessibilityRole="button" hitSlop={12} onPress={() => navigation.navigate('SurveyList')}>
          <Text style={{ color: brand.colors.primary, marginTop: 12, fontWeight: '600' }}>Back to surveys</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const draft = answers[question.id] ?? {
    questionId: question.id,
    answerText: null,
    selectedOptionIds: [],
  };

  const total = questions.length;
  const progress = ((currentIndex + 1) / total) * 100;

  const handleTextChange = (v: string) =>
    setAnswer(question.id, { answerText: v.trim() || null });

  const handleOptionToggle = (optId: string) => {
    const multi = question.questionType === 'MULTI_CHOICE';
    if (multi) {
      const current = draft.selectedOptionIds;
      setAnswer(question.id, {
        selectedOptionIds: current.includes(optId)
          ? current.filter((id) => id !== optId)
          : [...current, optId],
      });
    } else {
      setAnswer(question.id, { selectedOptionIds: [optId] });
    }
  };

  const canAdvance = (): boolean => {
    if (!question.isRequired) return true;
    const type: QuestionType = question.questionType;
    if (type === 'TEXT' || type === 'NUMBER' || type === 'DATE') {
      return !!(draft.answerText?.trim());
    }
    if (type === 'YES_NO') return !!(draft.answerText?.trim());
    return draft.selectedOptionIds.length > 0;
  };

  const goNext = () => {
    if (currentIndex < total - 1) {
      setCurrentIndex((n) => n + 1);
    } else {
      navigation.navigate('SurveyReview');
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: brand.colors.infoSoft }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}><Button title="Back to surveys" variant="secondary" icon="arrow-back-outline" onPress={() => navigation.navigate('SurveyList')} /></View>
      <DraftBanner draft={formDraft} />
      {/* Progress bar */}
      <View style={{ backgroundColor: '#dbeafe', height: 4 }}>
        <View style={{ height: 4, backgroundColor: brand.colors.primary, width: `${progress}%` }} />
      </View>

      {/* Question counter */}
      <View
        style={{
          paddingHorizontal: 20, paddingTop: 14, paddingBottom: 4,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        }}
      >
        <Text style={{ fontSize: 13, color: brand.colors.gray }}>
          Question {currentIndex + 1} of {total}
        </Text>
        {question.isRequired && (
          <View style={{ backgroundColor: brand.colors.errorSoft, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
            <Text style={{ fontSize: 13, color: brand.colors.error, fontWeight: '600' }}>Required</Text>
          </View>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
        {/* Farmer tag */}
        <View
          style={{
            flexDirection: 'row', alignItems: 'center', marginBottom: 18,
            backgroundColor: brand.colors.infoSoft, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
            alignSelf: 'flex-start',
          }}
        >
          <Ionicons name="person-outline" size={14} color={brand.colors.primary} style={{ marginRight: 6 }} />
          <Text style={{ fontSize: 13, color: brand.colors.primary, fontWeight: '600' }}>
            {selectedFarmer.firstName} {selectedFarmer.lastName}
          </Text>
        </View>

        {/* Question text */}
        <Text style={{ fontSize: 17, fontWeight: '700', color: brand.colors.text, marginBottom: 20, lineHeight: 24 }}>
          {question.questionText}
        </Text>

        {/* Question input */}
        {question.questionType === 'TEXT' && (
          <TextQuestion
            question={question}
            value={draft.answerText ?? ''}
            onChange={handleTextChange}
          />
        )}
        {question.questionType === 'NUMBER' && (
          <NumberQuestion
            question={question}
            value={draft.answerText ?? ''}
            onChange={handleTextChange}
          />
        )}
        {question.questionType === 'DATE' && (
          <DateQuestion
            value={draft.answerText ?? ''}
            onChange={handleTextChange}
          />
        )}
        {question.questionType === 'YES_NO' && (
          <YesNoQuestion
            value={draft.answerText ?? ''}
            onChange={(v) => setAnswer(question.id, { answerText: v })}
          />
        )}
        {(question.questionType === 'SINGLE_CHOICE' || question.questionType === 'MULTI_CHOICE') && (
          <ChoiceQuestion
            question={question}
            selectedIds={draft.selectedOptionIds}
            onToggle={handleOptionToggle}
            multi={question.questionType === 'MULTI_CHOICE'}
          />
        )}
      </ScrollView>

      {/* Navigation footer */}
      <View
        style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          backgroundColor: brand.colors.white, paddingHorizontal: 20, paddingVertical: 16,
          flexDirection: 'row', gap: 12,
          borderTopWidth: 1, borderTopColor: brand.colors.infoSoft,
          shadowColor: '#000', shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.04, shadowRadius: 6, elevation: 4,
        }}
      >
        {currentIndex > 0 && (
          <TouchableOpacity accessibilityRole="button" hitSlop={12}
            onPress={() => setCurrentIndex((n) => n - 1)}
            style={{
              flex: 1, paddingVertical: 14, borderRadius: 12,
              backgroundColor: brand.colors.infoSoft, alignItems: 'center',
            }}
          >
            <Text style={{ fontWeight: '600', color: brand.colors.darkGray }}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity accessibilityRole="button" hitSlop={12}
          onPress={goNext}
          disabled={!canAdvance()}
          style={{
            flex: 2, paddingVertical: 14, borderRadius: 12,
            backgroundColor: canAdvance() ? brand.colors.primary : brand.colors.lightGray,
            alignItems: 'center',
          }}
        >
          <Text style={{ fontWeight: '700', color: brand.colors.white, fontSize: 15 }}>
            {currentIndex < total - 1 ? 'Next' : 'Review Answers'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
