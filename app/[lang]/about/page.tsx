import { AboutPage } from "@/components/ui/AboutPage";
import { pageMetadata } from "@/lib/i18n/meta";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">) {
  return pageMetadata((await params).lang, "about");
}

export default async function Page({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  return <AboutPage lang={lang} />;
}
