import brand from "../assets/branding/central-pearl-original-v29.jpg.asset.json";

export const SERVICE_LOGO = brand.url;
export const SERVICE_LINKS = [
  { path: "/magasin", key: "shop" },
  { path: "/selection", key: "selection" },
  { path: "/actus", key: "news" },
  { path: "/nous-ecrire", key: "contact" },
] as const;

export const PARTNER_LABELS = {
  fr: "Partenaires et services", en: "Partners and services", es: "Socios y servicios", de: "Partner und Dienste",
  it: "Partner e servizi", pt: "Parceiros e serviços", ja: "パートナーとサービス", zh: "合作伙伴与服务",
  ko: "파트너 및 서비스", ar: "الشركاء والخدمات", hi: "साझेदार और सेवाएँ", ru: "Партнёры и услуги",
  tr: "Ortaklar ve hizmetler", nl: "Partners en diensten", pl: "Partnerzy i usługi", id: "Mitra dan layanan",
  th: "พันธมิตรและบริการ", vi: "Đối tác và dịch vụ",
};