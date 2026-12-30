export const searchKey = (text: string) =>
  text.normalize('NFC').toLocaleLowerCase('lt')
