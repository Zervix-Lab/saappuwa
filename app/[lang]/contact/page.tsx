import { PlaceholderPage } from "@/components/ui/PlaceholderPage";
import { pageMetadata } from "@/lib/i18n/meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">) {
  return pageMetadata((await params).lang, "contact");
}

export default async function Page({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  return <PlaceholderPage lang={lang} page="contact" />;
}
