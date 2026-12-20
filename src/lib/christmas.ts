/** Local calendar dates: Christmas and the New Year celebration. */
export function isChristmasSeason(date: Date): boolean {
  const month = date.getMonth();
  const day = date.getDate();
  return (month === 11 && day >= 18) || (month === 0 && day <= 5);
}