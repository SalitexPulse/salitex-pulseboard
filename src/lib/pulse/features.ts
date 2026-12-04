/** Things that are built but switched off or on for now (Huzaifah, 4 Dec). Flip a value to bring a feature back. */
export const FEATURES = {
  /** Quiet hours: no alerts are sent yet, so a quiet window would do nothing. Hidden. */
  quietHours: false,
  /** The little XS S M L XL chips on best-sellers (and the Sizes column). Hidden. */
  sizeChips: false,
  /** Sales by city: comes from Shopify orders (shipping city). Shown, labelled SAMPLE until Shopify is connected. */
  salesByCity: true,
  /** Sales by hour: comes from Shopify order times. Shown, labelled SAMPLE until Shopify is connected. */
  salesByHour: true,
} as const;
