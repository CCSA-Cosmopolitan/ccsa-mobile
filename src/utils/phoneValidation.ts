/** Store a complete Nigerian mobile number in the eleven-digit local form. */
export function capturePhone(value: string): string | null {
  const text=value.trim().replace(/[\s().-]/g,'');
  if(!/^(?:0\d{10}|\+?234\d{10})$/.test(text))return null;
  const local=text.replace(/^\+?234/,'0');
  return /^0(70|80|81|90|91)\d{8}$/.test(local)?local:null;
}
