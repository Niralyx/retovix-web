/** Sets a native value and fires React's onChange, controlled or not. */
export function setNativeValue(element: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement;
  Object.getOwnPropertyDescriptor(proto.prototype, 'value')?.set?.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Gives the browser a CSV file to save. */
export function downloadCsv(name: string, csv: string) {
  // The mark at the start makes Excel read it as UTF-8.
  saveFile(name, new Blob([String.fromCharCode(0xfeff), csv], { type: 'text/csv;charset=utf-8' }));
}

/** Puts a file into the downloads of the browser. */
export function saveFile(name: string, file: Blob) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}
