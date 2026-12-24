import { PlaceholderPage } from "@/components/ui/PlaceholderPage";
import { pageMetadata } from "@/lib/i18n/meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/privacy">) {
  return pageMetadata((await params).lang, "privacy");
}

export default async function Page({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  return <PlaceholderPage lang={lang} page="privacy" />;
}
