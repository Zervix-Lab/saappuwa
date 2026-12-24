import { PlaceholderPage } from "@/components/ui/PlaceholderPage";
import { pageMetadata } from "@/lib/i18n/meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/terms">) {
  return pageMetadata((await params).lang, "terms");
}

export default async function Page({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  return <PlaceholderPage lang={lang} page="terms" />;
}
