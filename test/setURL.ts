export const setURL = (url: string) =>
  (
    window as unknown as {happyDOM: {setURL: (url: string) => void}}
  ).happyDOM.setURL(url)
