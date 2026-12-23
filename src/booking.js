// ყველა „კონსულტაციაზე ჩაწერის“ ღილაკი პირდაპირ ფორმასთან მიდის (id="booking", contact.jsx).
// სხვა გვერდიდან: ბმული BOOKING_PATH. იმავე გვერდზე: openBooking().
export const BOOKING_HASH = "#booking";
export const BOOKING_PATH = `/contact${BOOKING_HASH}`;
export const BOOKING_EVENT = "ikr:book";

export const openBooking = () => window.dispatchEvent(new Event(BOOKING_EVENT));
