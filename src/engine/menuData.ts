export interface BottleSignatureServe {
  baseId: string;
  origin: string;
  priceBand: string;
  signatureName: string;
  recommendedMixerId: string;
  recommendedGarnishId: string;
  recommendedIce: boolean;
  pourMl: number;
  mixerMl: number;
  ratioLabel: string;
  whyItWorks: string;
  proTip: string;
  altServe: string;
}

export const BOTTLE_MENU: BottleSignatureServe[] = [
  // ── WHISKY (6) ───────────────────────────────────────────────
  {
    baseId: "jw-black",
    origin: "Scotland (12 YO Blend)",
    priceBand: "₹3,200 – ₹4,200",
    signatureName: "Black Label Highball",
    recommendedMixerId: "soda",
    recommendedGarnishId: "orange",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 125,
    ratioLabel: "1 : 2.5",
    whyItWorks:
      "Crisp club soda keeps the signature coastal smoke transparent while lifting dark fruit and butterscotch.",
    proTip:
      "Chill the glass and soda beforehand — pour down the inside wall and lift once with a bar spoon.",
    altServe: "Also great: 50 ml + 150 ml Ginger Ale with a lemon strip.",
  },
  {
    baseId: "jw-red",
    origin: "Scotland (Blended Scotch)",
    priceBand: "₹1,600 – ₹2,200",
    signatureName: "Johnnie & Ginger",
    recommendedMixerId: "ginger-ale",
    recommendedGarnishId: "lemon",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 150,
    ratioLabel: "1 : 3",
    whyItWorks:
      "Fiery ginger spice cuts right through the lively cinnamon and youthful grain bite built for mixing.",
    proTip:
      "Pack the highball tall with solid ice cubes to keep carbonation sharp through the last sip.",
    altServe: "Also great: 50 ml + 150 ml Club Soda with fresh lime.",
  },
  {
    baseId: "amrut-fusion",
    origin: "Bengaluru, India",
    priceBand: "₹3,600 – ₹4,800",
    signatureName: "Fusion Soda (Tight Ratio)",
    recommendedMixerId: "soda",
    recommendedGarnishId: "orange",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 100,
    ratioLabel: "1 : 2",
    whyItWorks:
      "At 50% ABV with dense peat, cocoa, and spiced marmalade, a tighter 1:2 soda ratio preserves depth without drowning it.",
    proTip:
      "Use clean, neutral club soda — never sweet mixers — so Indian and Scottish barley stay front and center.",
    altServe: "Also great: 45 ml + 20 ml Spring Water for slow nosing.",
  },
  {
    baseId: "glenfiddich-12",
    origin: "Speyside, Scotland",
    priceBand: "₹4,800 – ₹6,200",
    signatureName: "Speyside Crisp Soda",
    recommendedMixerId: "soda",
    recommendedGarnishId: "lemon",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 125,
    ratioLabel: "1 : 2.5",
    whyItWorks:
      "Lightly sparkling soda and bright lemon zest amplify fresh orchard pear and gentle honeyed oak.",
    proTip:
      "Express a thin lemon peel over the rim so citrus oils float above the pear aroma.",
    altServe: "Also great: 50 ml + 125 ml sparkling apple juice/soda.",
  },
  {
    baseId: "paul-john-brilliance",
    origin: "Goa, India",
    priceBand: "₹3,000 – ₹4,200",
    signatureName: "Brilliance Citrus Highball",
    recommendedMixerId: "soda",
    recommendedGarnishId: "mint",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 125,
    ratioLabel: "1 : 2.5",
    whyItWorks:
      "Clean soda with fresh mint lifts tropical honey and Demerara sweetness shaped by Goa’s coastal maturation.",
    proTip:
      "Slap the mint sprig once between your palms before placing it on top to release aroma cleanly.",
    altServe: "Also great: 50 ml + 120 ml chilled coconut water.",
  },
  {
    baseId: "monkey-shoulder",
    origin: "Speyside, Scotland",
    priceBand: "₹3,800 – ₹5,000",
    signatureName: "Ginger Monkey",
    recommendedMixerId: "ginger-ale",
    recommendedGarnishId: "orange",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 150,
    ratioLabel: "1 : 3",
    whyItWorks:
      "Velvety vanilla malt stands up easily to dry ginger ale while the orange wheel locks into its zesty finish.",
    proTip:
      "Tuck an orange wheel right beside the ice so every sip carries fresh citrus aroma.",
    altServe: "Also great: 50 ml + 150 ml Club Soda for a drier pour.",
  },

  // ── RUM (6) ──────────────────────────────────────────────────
  {
    baseId: "old-monk-supreme",
    origin: "Ghaziabad, India",
    priceBand: "₹650 – ₹1,100",
    signatureName: "Classic Monk & Cola",
    recommendedMixerId: "cola",
    recommendedGarnishId: "lime",
    recommendedIce: true,
    pourMl: 60,
    mixerMl: 150,
    ratioLabel: "1 : 2.5",
    whyItWorks:
      "Cola’s caramelized spice balances Old Monk’s rich molasses and oak, while squeezed lime cuts the sweetness.",
    proTip:
      "Always add a generous squeeze of fresh lime — it transforms a heavy sweet pour into a crisp long drink.",
    altServe: "Also great: 60 ml + 120 ml spicy Ginger Ale/Beer + lime.",
  },
  {
    baseId: "bacardi-ocho",
    origin: "Puerto Rico (8 YO)",
    priceBand: "₹3,000 – ₹4,200",
    signatureName: "Ocho Reserve Highball",
    recommendedMixerId: "ginger-ale",
    recommendedGarnishId: "orange",
    recommendedIce: true,
    pourMl: 60,
    mixerMl: 120,
    ratioLabel: "1 : 2",
    whyItWorks:
      "A refined 1:2 ratio with dry ginger ale highlights toasted oak, dried apricot, and nutmeg without overpowering them.",
    proTip:
      "Large clear ice keeps this 8-year aged rum structured and silky from first sip to last.",
    altServe: "Also great: 50 ml Neat or over one large ice cube.",
  },
  {
    baseId: "diplomatico-exclusiva",
    origin: "Venezuela (Up to 12 YO)",
    priceBand: "₹5,500 – ₹7,500",
    signatureName: "Reserva Sipper",
    recommendedMixerId: "neat",
    recommendedGarnishId: "orange",
    recommendedIce: false,
    pourMl: 45,
    mixerMl: 0,
    ratioLabel: "Neat",
    whyItWorks:
      "Rich dark cocoa, caramel, and orange peel make this a true sipping rum — best experienced undiluted first.",
    proTip:
      "Let it rest 20 seconds in a rocks glass, then gently twist orange peel over the surface.",
    altServe: "Also great: 60 ml over a large ice cube (Old Fashioned style).",
  },
  {
    baseId: "kraken-spiced",
    origin: "Caribbean",
    priceBand: "₹3,000 – ₹4,200",
    signatureName: "The Perfect Storm",
    recommendedMixerId: "ginger-ale",
    recommendedGarnishId: "lime",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 150,
    ratioLabel: "1 : 3",
    whyItWorks:
      "Kraken’s bold 47% ABV and dark clove/espresso spice need a full 1:3 ginger kick and bright lime to stay balanced.",
    proTip:
      "Swap in spicy ginger beer when available for an even bolder dark-and-stormy bite.",
    altServe: "Also great: 50 ml + 150 ml Craft Cola with fresh lime.",
  },
  {
    baseId: "bacardi-blanca",
    origin: "Puerto Rico",
    priceBand: "₹1,000 – ₹1,500",
    signatureName: "Crisp Cuba Libre / Soda",
    recommendedMixerId: "cola",
    recommendedGarnishId: "lime",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 150,
    ratioLabel: "1 : 3",
    whyItWorks:
      "Dry, clean cane spirit with subtle almond lets cola and squeezed lime deliver an effortlessly refreshing long drink.",
    proTip:
      "Drop the squeezed lime shell right into the glass for subtle bitter peel oils.",
    altServe: "Also great: 50 ml + 150 ml Soda with mint and lime.",
  },
  {
    baseId: "malibu-coconut",
    origin: "Barbados / Global",
    priceBand: "₹1,800 – ₹2,500",
    signatureName: "Coconut Fizz",
    recommendedMixerId: "soda",
    recommendedGarnishId: "lime",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 150,
    ratioLabel: "1 : 3",
    whyItWorks:
      "Low-ABV (21%) and richly sweet, dry club soda + lime balances the toasted coconut without adding extra sugar.",
    proTip:
      "Always balance Malibu with sharp acidity (lime or pineapple juice) over abundant ice.",
    altServe: "Also great: 50 ml + 150 ml chilled pineapple juice.",
  },

  // ── VODKA (5) ────────────────────────────────────────────────
  {
    baseId: "grey-goose",
    origin: "France (Picardie Wheat)",
    priceBand: "₹4,500 – ₹6,000",
    signatureName: "Goose & Crisp Soda",
    recommendedMixerId: "soda",
    recommendedGarnishId: "lemon",
    recommendedIce: true,
    pourMl: 45,
    mixerMl: 135,
    ratioLabel: "1 : 3",
    whyItWorks:
      "Zero-sugar soda preserves Grey Goose’s silky wheat texture, floral nose, and subtle sweet almond finish.",
    proTip:
      "Serve ultra-cold with a freshly cut lemon wheel or crisp lime wedge.",
    altServe: "Also great: 60 ml stirred icy cold with a lemon twist.",
  },
  {
    baseId: "absolut",
    origin: "Sweden (Winter Wheat)",
    priceBand: "₹1,800 – ₹2,600",
    signatureName: "Absolut & Tonic",
    recommendedMixerId: "tonic",
    recommendedGarnishId: "lime",
    recommendedIce: true,
    pourMl: 45,
    mixerMl: 120,
    ratioLabel: "1 : 2.7",
    whyItWorks:
      "Full-bodied Swedish grain character pairs cleanly with tonic’s bright quinine snap and fresh lime.",
    proTip:
      "Keep the tonic fridge-cold so the carbonation stays crisp and lifted.",
    altServe: "Also great: 45 ml + 135 ml Ginger Ale (Mule style).",
  },
  {
    baseId: "belvedere",
    origin: "Poland (Dankowskie Rye)",
    priceBand: "₹4,500 – ₹6,000",
    signatureName: "Belvedere Crisp Spritz",
    recommendedMixerId: "tonic",
    recommendedGarnishId: "lemon",
    recommendedIce: true,
    pourMl: 45,
    mixerMl: 120,
    ratioLabel: "1 : 2.7",
    whyItWorks:
      "Rye-driven white pepper and velvet cream come alive against dry botanical tonic and bright citrus.",
    proTip:
      "Try a grapefruit or lemon twist — the bitter zest locks into the peppery finish.",
    altServe: "Also great: 45 ml + 120 ml Club Soda with lemon peel.",
  },
  {
    baseId: "ketel-one",
    origin: "Netherlands (Pot-Still Wheat)",
    priceBand: "₹2,800 – ₹3,800",
    signatureName: "Ketel One & Soda",
    recommendedMixerId: "soda",
    recommendedGarnishId: "mint",
    recommendedIce: true,
    pourMl: 45,
    mixerMl: 100,
    ratioLabel: "1 : 2.2",
    whyItWorks:
      "A slightly tighter 1:2.2 soda pour showcases copper pot-still honey and lemon peel vibrancy.",
    proTip:
      "Add fresh mint or cucumber ribbon to elevate its naturally crisp botanical nose.",
    altServe: "Also great: 45 ml + 120 ml Botanical Tonic + lemon.",
  },
  {
    baseId: "ciroc",
    origin: "France (Fine Grapes)",
    priceBand: "₹4,800 – ₹6,200",
    signatureName: "Cîroc & Tonic",
    recommendedMixerId: "tonic",
    recommendedGarnishId: "lime",
    recommendedIce: true,
    pourMl: 50,
    mixerMl: 150,
    ratioLabel: "1 : 3",
    whyItWorks:
      "Because it’s distilled from French grapes, tonic’s dry bitterness frames Cîroc’s soft fruity lift beautifully.",
    proTip:
      "Drop in 2–3 chilled green grapes alongside lime for the classic signature presentation.",
    altServe: "Also great: 50 ml + 150 ml Club Soda + fresh lime.",
  },
];

export function getSignatureServe(baseId: string): BottleSignatureServe | undefined {
  return BOTTLE_MENU.find((item) => item.baseId === baseId);
}
