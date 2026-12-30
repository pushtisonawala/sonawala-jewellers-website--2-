import { BRAND } from "./brand";

type Field = { name: string; label: string; kind: "line" | "text" | "image" };
type Block = { key: string; title: string; aiKnowledge: boolean; slug?: string; fields: Field[]; defaults: Record<string, string> };

const page = (key: string, slug: string, title: string, body: string): Block => ({
  key, slug, title, aiKnowledge: true,
  fields: [{ name: "title", label: "Page title", kind: "line" }, { name: "body", label: "Text (blank line starts a paragraph)", kind: "text" }],
  defaults: { title, body },
});

/** Every editable block. Admin → Content edits these; `defaults` are what the seed writes. */
export const CONTENT_BLOCKS: Block[] = [
  {
    key: "home.hero", title: "Homepage banner", aiKnowledge: false,
    fields: [
      { name: "heading", label: "Heading", kind: "line" },
      { name: "body", label: "Text", kind: "text" }, { name: "bodyMobile", label: "Text on phones", kind: "text" },
      { name: "image", label: "Image", kind: "image" }, { name: "imageAlt", label: "Image description", kind: "line" },
    ],
    defaults: {
      heading: "Banaras gold, for every day and the big day.",
      body: `Hallmarked 22K gold, Kundan bridal sets, certified diamonds and 925 silver, from our Varanasi showroom to your door. Since ${BRAND.founded}.`,
      bodyMobile: `Hallmarked gold, Kundan, diamonds and silver from Varanasi, since ${BRAND.founded}.`,
      image: "/images/hero_bridal_kundan.webp", imageAlt: "22K gold Kundan and Polki bridal necklace set by Shri Sonawala Jewellers",
    },
  },
  {
    key: "home.offer", title: "Offer strip above every page", aiKnowledge: false,
    fields: [{ name: "text", label: "Words", kind: "line" }, { name: "link", label: "Opens", kind: "line" }],
    defaults: { text: "Free insured delivery on every order. Shop now", link: "/collections" },
  },
  {
    key: "home.promises", title: "Homepage promises", aiKnowledge: true,
    fields: [1, 2, 3, 4].flatMap((n) => [{ name: `title${n}`, label: `Promise ${n}`, kind: "line" as const }, { name: `text${n}`, label: `Promise ${n} detail`, kind: "line" as const }]),
    defaults: {
      title1: "BIS 916 & IGI Certified", text1: "100% purity guarantee on every piece", title2: "15-Day Easy Exchange", text2: "Lifetime gold buyback at live rate",
      title3: "Signature Gift Box", text3: "Complimentary Banarasi velvet wrap", title4: "Bhaironath Showroom", text4: `Trusted in Varanasi since ${BRAND.founded}`,
    },
  },
  page("page.heritage", "heritage", "Our Heritage", `Shri Sonawala Jewellers was founded in ${BRAND.founded} in Varanasi, the city its makers still call Kashi.\n\nOur showroom stands at K-45/9, Bhaironath. Here you will find hallmarked 22K gold, Kundan and Polki bridal sets, Meenakari kadas, certified diamonds and 925 sterling silver.\n\nMuch of what we make is for weddings. Families come to us to choose the haar, the jhumkas and the kadas that will be worn once with ceremony and then kept for the next generation.`),
  page("page.care", "jewellery-care", "Jewellery Care", "Put jewellery on last, after perfume, hairspray and cream, and take it off first.\n\nKundan and Polki: keep these pieces completely dry. Water can reach the foil behind the stones and dull them. Wipe with a soft dry cloth and store flat in the velvet box.\n\n22K gold: wash in lukewarm water with a drop of mild soap, dry with a soft cloth, and store each piece separately, because 22K gold is soft and scratches.\n\nDiamonds: soak briefly in warm water with mild soap, clean behind the stone with a very soft brush, then rinse and dry.\n\n925 silver: silver darkens naturally in air. Keep it in its pouch and polish with a silver cloth. Avoid toothpaste and abrasive powders."),
  page("page.exchange", "exchange-and-buyback", "Exchange and Buyback", "You can exchange a piece within 15 days. Bring it to our Bhaironath showroom, unworn, with its invoice and hallmark certificate.\n\nWe buy back our gold for life at the live rate on the day.\n\nTo arrange an exchange or buyback, call the showroom concierge on +91 98390 59963."),
  page("page.delivery", "delivery-and-pickup", "Delivery and Pickup", "Home delivery is insured and free. Each parcel is tamper-evident and carries the BIS hallmark certificate and a Banarasi velvet box.\n\nYou can also collect from K-45/9, Bhaironath. Your pieces are reserved at the showroom for 48 hours.\n\nEnter your PIN code on any product page to see delivery times."),
];
export const blockByKey = (key: string) => CONTENT_BLOCKS.find((b) => b.key === key);
export const pageBySlug = (slug: string) => CONTENT_BLOCKS.find((b) => b.slug === slug);
