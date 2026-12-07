export function printTicket(ticket: HTMLElement | null): boolean {
  if (!ticket) return false;
  window.print();
  return true;
}
