/** Facts taken from the supplied designs, with the founding year set to 1738. */
export const BRAND = {
  name: "Shri Sonawala Jewellers",
  short: "Shri Sonawala",
  founded: 1738,
  city: "Varanasi",
  area: "Bhaironath",
  addressFull: "K-45/9, Bhaironath (near Gujrat Vidya Mandir / VP Gujjar Inter College), Varanasi, Uttar Pradesh 221001.",
  addressMedium: "K-45/9, Bhaironath (near Gujrat Vidya Mandir / VP Gujjar Inter College), Varanasi 221001.",
  addressMobile: "K-45/9, Bhaironath (near Gujrat Vidya Mandir), Varanasi 221001",
  addressShort: "K-45/9, Bhaironath, Varanasi 221001",
  phone: "+91 98390 59963",
  phoneHref: "tel:+919839059963",
  hours: "Mon–Thu & Sat: 10:00 AM–8:30 PM • Fri: 11:00 AM–8:30 PM • Sun: Closed",
  hoursShort: "Mon–Thu & Sat: 10 AM–8:30 PM • Fri: 11 AM–8:30 PM • Sun: Closed",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=Shri+Sonawala+Jewellers+Bhaironath+Varanasi",
} as const;

export const HOURS = [["Mon to Thu, Sat", "10 am – 8:30 pm"], ["Friday", "11 am – 8:30 pm"], ["Sunday", "Closed"]] as const;

export const CRAFTS = [
  { slug: "22k-gold", nav: "22K Gold", chip: "22K Gold" },
  { slug: "kundan-polki", nav: "Kundan & Polki", chip: "Kundan" },
  { slug: "diamond-studio", nav: "Diamonds", chip: "Diamond" },
  { slug: "925-silver", nav: "925 Silver", chip: "925 Silver" },
] as const;

export const OCCASIONS = [
  { value: "wedding", label: "Wedding" },
  { value: "festive", label: "Festive & Puja" },
  { value: "daily", label: "Daily Wear" },
  { value: "gifting", label: "Gifting" },
] as const;

export const PRICE_BANDS = [
  { value: "all", label: "All Prices", min: undefined, max: undefined },
  { value: "under5k", label: "Under ₹5,000", min: undefined, max: 499_999 },
  { value: "5kto30k", label: "₹5,000 – ₹30,000", min: 500_000, max: 3_000_000 },
  { value: "above30k", label: "₹30,000 & Above", min: 3_000_001, max: undefined },
] as const;

export const SLOTS = ["11:30 AM – 1:00 PM", "4:00 PM – 6:30 PM"] as const;
export const SLOT_CAPACITY = 3;
