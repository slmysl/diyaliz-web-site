import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Mail,
  MapPin,
  Phone,
  Stethoscope,
} from "lucide-react";
import { getPublicSiteSettings, getPublishedBlogPosts, getPublishedDoctors, getPublishedFaqs, getPublishedGallery } from "@/lib/server-data";
import { createPageMetadata } from "@/lib/site-seo";

export const instant = false;

export const metadata = createPageMetadata({
  title: "Afyon Can Diyaliz | Güvenli ve Konforlu Diyaliz",
  description: "Afyon Can Diyaliz'de hasta odaklı, güvenli ve konforlu diyaliz hizmetleri.",
  path: "/",
});

const services = [
  {
    number: "01",
    title: "Merkez Hemodiyalizi",
    description:
      "Merkezimizde sağlık ekibi eşliğinde sunulan tedavi ve takip hizmetleri hakkında bilgi alın.",
    image: "/images/diyaliz-salonu.jpg",
    imageAlt: "Diyaliz merkezinin tedavi salonu",
  },
  {
    number: "02",
    title: "Ev Hemodiyalizi",
    description:
      "Ev hemodiyalizi seçenekleri ve uygulama süreci hakkında ekibimizden bilgi alın.",
    image: "/images/bekleme-alani.jpg",
    imageAlt: "Merkezimizin aydınlık iç mekânı",
  },
  {
    number: "03",
    title: "Tatilde Diyaliz",
    description:
      "Afyonkarahisar ziyaretiniz sırasında diyaliz tedavisi planlaması için merkezimizle iletişime geçin.",
    image: "/images/bina.jpg",
    imageAlt: "Afyon Can Diyaliz merkezi",
  },
];

const carePrinciples = [
  "Hasta odaklı iletişim ve kişiye özel takip",
  "Deneyimli sağlık ekibiyle koordineli bakım",
  "Konfor ve hijyeni gözeten tedavi alanları",
];

const treatmentSteps = [
  { title: "Tedavi başvurusu", text: "Randevu talebinizi iletin." },
  { title: "Değerlendirme", text: "Sağlık ekibimiz başvurunuzu değerlendirir." },
  { title: "Kişiye özel plan", text: "Tedavi planınız ihtiyaçlarınıza göre hazırlanır." },
  { title: "Diyaliz seansı", text: "Tedaviniz merkezimizde uygulanır." },
  { title: "Takip ve destek", text: "Tedavi süreciniz boyunca ekibimiz yanınızdadır." },
  { title: "Sürekli iletişim", text: "Sorularınız için merkezimizle iletişim kurabilirsiniz." },
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#1e70b8]">
      {children}
    </p>
  );
}

function SectionTitle({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-2xl">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-[#0a2a5e] sm:text-3xl">
        {title}
      </h2>
      {description && (
        <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-[15px]">
          {description}
        </p>
      )}
    </div>
  );
}

function ImageCard({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      unoptimized
      sizes="(max-width: 768px) 100vw, 33vw"
      className={className ?? "object-cover"}
    />
  );
}

function HomeFallback() {
  return (
    <main className="min-h-screen bg-white" aria-label="Sayfa yükleniyor">
      <div className="h-[48vh] bg-[#f3f7fa]" />
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeFallback />}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  const [settings, doctors, gallery, faqs, posts] = await Promise.all([
    getPublicSiteSettings(),
    getPublishedDoctors(3),
    getPublishedGallery(3),
    getPublishedFaqs(4),
    getPublishedBlogPosts(3),
  ]);

  const siteName = settings?.siteName?.trim() || "Afyon Can Diyaliz";
  const phone = settings?.phone?.trim() || "0 272 213 30 09";
  const phoneHref = phone.replace(/[^\d+]/g, "");
  const email = settings?.email?.trim() || "afyoncan@gmail.com";
  const address = "Selçuklu Mah. Atatürk Cad. No: 54/A, Afyonkarahisar";
  const workingHours = "Pazartesi–Cumartesi: 07:00–16:00\nPazar: Kapalı";
  const getDirectionsUrl = (centerAddress: string) =>
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(centerAddress)}`;

  return (
    <main className="overflow-hidden bg-white text-slate-800">
      <section className="relative flex min-h-[620px] items-center overflow-hidden bg-[#071d35] px-5 py-16 text-white sm:min-h-[680px] lg:px-8">
        <Image src="/images/hero.jpg" alt="Afyon Can Diyaliz tedavi merkezinden bir görünüm" fill priority sizes="100vw" className="object-cover object-center" />
        <div className="absolute inset-0 bg-[#071d35]/55" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#071d35]/90 via-[#0a2a5e]/65 to-[#0a2a5e]/20" />
        <div className="relative mx-auto w-full max-w-7xl">
          <div className="max-w-2xl">
            <p className="inline-flex rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wide text-white">Afyonkarahisar · Diyaliz Merkezi</p>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Diyaliz sürecinizde güven ve yakın destek.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-8 text-blue-50 sm:text-lg">
              {siteName} olarak tedavi yolculuğunuzun her adımında sizi dinliyor,
              bilgilendiriyor ve sağlık ekibimizle yanınızda oluyoruz.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                href="/randevu-al"
                className="inline-flex min-h-12 items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-[#0a3a82] transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <CalendarDays aria-hidden="true" className="h-4 w-4" />
                Randevu talep edin
              </Link>
              <a href="#hizmetler" className="inline-flex min-h-12 items-center gap-1.5 px-2 text-sm font-semibold text-white underline decoration-white/60 underline-offset-4 transition-colors hover:text-blue-100">
                Hizmetleri inceleyin <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </a>
            </div>
          </div>

        </div>
      </section>

      <section id="hizmetler" className="scroll-mt-24 px-5 py-12 sm:py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <SectionTitle
            eyebrow="Hizmetlerimiz"
            title="İhtiyacınıza uygun bakım seçenekleri"
            description="Merkezimizde sunulan hizmetler ve tedavi süreci hakkında ekibimizden bilgi alabilirsiniz."
          />

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <article
                key={service.number}
                className="group flex h-full min-w-0 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                  <ImageCard src={service.image} alt={service.imageAlt} className="object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[11px] font-semibold tracking-wide text-[#1e70b8]">{service.number}</p>
                  <h3 className="mt-2 text-base font-bold leading-6 text-[#0a2a5e] sm:text-lg">{service.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{service.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="hakkimizda" className="scroll-mt-24 bg-[#f4f7f9] px-5 py-12 sm:py-14 lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="relative min-h-[280px] overflow-hidden rounded-lg sm:min-h-[380px]">
            <ImageCard src="/images/bina.jpg" alt={siteName + " sağlık merkezi"} />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071d35]/70 to-transparent px-4 pb-4 pt-10 text-sm font-semibold text-white sm:px-5">
              Özel Afyoncan Diyaliz Merkezi
            </div>
          </div>
          <div>
            <SectionTitle
              eyebrow="Hakkımızda"
              title={siteName + "’de bakımın merkezinde siz varsınız"}
              description="Diyaliz tedavisini yalnızca bir seans olarak değil, günlük yaşamınızın önemli bir parçası olarak görüyoruz. Ekibimiz tedavi süreciniz boyunca sizi bilgilendirmek ve desteklemek için çalışır."
            />
            <ul className="mt-6 space-y-3 border-t border-slate-200 pt-5">
              {carePrinciples.map((principle) => (
                <li key={principle} className="flex items-start gap-3 text-sm leading-6 text-slate-700">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1e70b8]" />
                  {principle}
                </li>
              ))}
            </ul>
            <Link href="/hakkimizda" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#0a3a82] underline decoration-slate-300 underline-offset-4 transition-colors hover:text-[#1e70b8]">
              Merkezimizi tanıyın <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <section id="doktorlar" className="scroll-mt-24 px-5 py-12 sm:py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <SectionTitle
              eyebrow="Uzman ekibimiz"
              title="Doktorlarımız"
              description="Yayınlanan doktor profillerini ve uzmanlık bilgilerini inceleyin."
            />
            <Link href="/doktorlar" className="inline-flex w-fit items-center gap-2 text-sm font-bold text-[#0a3a82]">
              Tüm doktorlarımız <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {doctors.length ? (
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
            <article key={doctor.id} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
              <div className="relative h-64 overflow-hidden bg-[#edf3f7] sm:h-72">
                    {doctor.imageUrl ? (
                      <ImageCard src={doctor.imageUrl} alt={doctor.name} className="object-cover object-top" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[#0a3a82]"><Stethoscope className="h-16 w-16 opacity-50" /></div>
                    )}
                  </div>
              <div className="p-4 sm:p-5">
                    <h3 className="text-base font-bold text-[#0a2a5e] sm:text-lg">{doctor.name}</h3>
                    <p className="mt-1 text-sm font-semibold text-[#1e7fd0]">{doctor.title}</p>
                    {doctor.specialty && <p className="mt-2 text-sm text-slate-600">{doctor.specialty}</p>}
                    {doctor.bio && <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{doctor.bio}</p>}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 border-y border-slate-200 px-4 py-8 text-sm text-slate-600">
              Doktor profilleri yayınlandığında bu bölümde görüntülenecektir.
            </div>
          )}
        </div>
      </section>

      <section id="galeri" className="scroll-mt-24 bg-[#f4f7f9] px-5 py-12 sm:py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <SectionTitle
              eyebrow="Merkezimizden"
              title="Galeri"
              description="Yayınlanmış merkez fotoğraflarını keşfedin."
            />
            <Link href="/galeri" className="inline-flex w-fit items-center gap-2 text-sm font-bold text-[#0a3a82]">
              Galerinin tamamı <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {gallery.length ? (
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {gallery.map((image) => (
              <Link key={image.id} href="/galeri" className="group relative block min-w-0 overflow-hidden rounded-xl bg-slate-200 shadow-sm">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <ImageCard src={image.imageUrl} alt={image.altText || image.title} className="object-cover transition duration-500 group-hover:scale-105" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071d35]/75 to-transparent p-4 pt-10 text-white">
                    <h3 className="font-bold">{image.title}</h3>
                    {image.description && <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/80">{image.description}</p>}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-8 border-y border-slate-200 px-4 py-8 text-sm text-slate-600">
              Yayınlanmış galeri fotoğrafları eklendiğinde burada görüntülenecektir.
            </div>
          )}
        </div>
      </section>

      <section id="sss" className="scroll-mt-24 px-5 py-12 sm:py-14 lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionTitle
              eyebrow="Bilgilendirme"
              title="Sıkça Sorulan Sorular"
              description="Diyaliz tedavisi ve merkezimizle ilgili yayınlanmış yanıtları inceleyin."
            />
            <Link href="/sikca-sorulan-sorular" className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[#0a3a82]">
              Tüm soruları görüntüle <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {faqs.length ? (
            <div className="divide-y divide-slate-200 border-y border-slate-200">
              {faqs.map((faq) => (
                <details key={faq.id} className="group py-4">
                  <summary className="cursor-pointer list-none pr-8 font-semibold leading-6 text-[#0a2a5e] marker:hidden">
                    {faq.question}
                  </summary>
                  <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-7 text-slate-600">{faq.answer}</p>
                </details>
              ))}
            </div>
          ) : (
            <div className="border-y border-slate-200 px-4 py-8 text-sm text-slate-600">
              Yayınlanmış sorular eklendiğinde burada yanıtlarıyla birlikte görüntülenecektir.
            </div>
          )}
        </div>
      </section>

      <section id="blog" className="scroll-mt-24 bg-[#f4f7f9] px-5 py-12 sm:py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <SectionTitle
              eyebrow="Sağlık notları"
              title="Blog"
              description="Yayınlanmış bilgilendirme yazılarımızdan seçtiklerimiz."
            />
            <Link href="/blog" className="inline-flex w-fit items-center gap-2 text-sm font-bold text-[#0a3a82]">
              Tüm yazılar <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {posts.length ? (
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
              <article key={post.id} className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  {post.coverImage ? (
                    <div className="relative aspect-[16/10] bg-slate-100">
                      <ImageCard src={post.coverImage} alt="" />
                    </div>
                  ) : (
                    <div className="flex aspect-[16/10] items-end bg-[#e8eff4] p-4 text-sm font-semibold text-[#0a3a82]">
                      {siteName}
                    </div>
                  )}
                <div className="p-4">
                    {post.publishedAt && (
                      <p className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                        <Clock3 className="h-3.5 w-3.5" />
                        {new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(post.publishedAt)}
                      </p>
                    )}
                    <h3 className="mt-3 text-lg font-bold leading-6 text-[#0a2a5e]">{post.title}</h3>
                    {post.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{post.excerpt}</p>}
                    <Link href={`/blog/${post.slug}`} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#1e7fd0]">
                      Devamını Oku <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-8 border-y border-slate-200 px-4 py-8 text-sm text-slate-600">
              Yayınlanmış blog yazısı bulunmuyor.
            </div>
          )}
        </div>
      </section>

      <section id="merkezler" className="scroll-mt-24 bg-[#f4f7f9] px-5 py-12 sm:py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <Eyebrow>Merkezlerimiz</Eyebrow>
          <div className="mt-3 grid gap-5 lg:grid-cols-[0.8fr_1.2fr] lg:items-end lg:gap-8">
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-4xl">Size yakın iki merkez</h2>
            <p className="max-w-2xl text-sm leading-7 text-slate-600 sm:text-[15px]">
              Afyonkarahisar Merkez ve Sandıklı diyaliz merkezlerimizin adres bilgilerine ulaşabilir, yol tarifi alabilirsiniz.
            </p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {[
              {
                label: "Afyonkarahisar Merkez",
                name: "Afyon Diyaliz",
                address: "Osmangazi Mahallesi 128. Sokak No: 15, Merkez / Afyonkarahisar",
                href: getDirectionsUrl("Osmangazi Mahallesi 128. Sokak No: 15, Merkez / Afyonkarahisar"),
              },
              {
                label: "Sandıklı",
                name: "Sandıklı Diyaliz",
                address: "Ece Mahallesi Mezbaha Caddesi No: 5, Sandıklı / Afyonkarahisar",
                href: "https://www.google.com/maps/search/?api=1&query=Ece+Mahallesi+Mezbaha+Caddesi+No%3A5+Sand%C4%B1kl%C4%B1+Afyonkarahisar",
              },
            ].map((center) => (
              <article key={center.name} className="flex min-w-0 flex-col rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-start gap-3">
                  <MapPin aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#1e70b8]" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#1e70b8]">{center.label}</p>
                    <h3 className="mt-2 break-words text-lg font-bold leading-6 text-[#0a2a5e]">{center.name}</h3>
                    <p className="mt-2 break-words text-sm leading-6 text-slate-600">{center.address}</p>
                  </div>
                </div>
                <a href={center.href} target="_blank" rel="noopener noreferrer" className="group mt-5 inline-flex min-h-10 w-fit items-center gap-2 border-t border-slate-100 pt-3 text-sm font-semibold text-[#0a3a82] hover:text-[#1e70b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e70b8]">
                  Yol tarifi alın <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="tedavi-sureci" className="scroll-mt-24 px-5 py-12 sm:py-14 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <SectionTitle eyebrow="Tedavi sürecimiz" title="Her adımda yanınızdayız" description="Başvurudan tedavi takibine uzanan süreçte sağlık ekibimiz sizinle iletişim halinde olur." />
          <ol className="mt-8 grid grid-cols-1 border-l border-t border-slate-200 sm:grid-cols-2 lg:grid-cols-3">
            {treatmentSteps.map((step, index) => (
              <li key={step.title} className="flex min-h-36 min-w-0 gap-4 border-b border-r border-slate-200 bg-white p-5 sm:p-6">
                <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold tabular-nums text-[#1e70b8] ring-1 ring-blue-100">{String(index + 1).padStart(2, "0")}</span>
                <div className="min-w-0 pt-1">
                  <h3 className="font-semibold leading-6 text-[#0a2a5e]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="randevu" className="scroll-mt-24 border-t border-slate-200 bg-[#f4f7f9] px-5 py-10 sm:py-12 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-7 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <Eyebrow>Randevu talebi</Eyebrow>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0a2a5e] sm:text-3xl">Randevu talebinizi iletin</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Tarih ve saat tercihinizi form üzerinden bize gönderin. Talebiniz değerlendirildikten sonra ekibimiz sizinle iletişime geçecektir.
            </p>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {phone && phoneHref && <a className="inline-flex min-h-9 items-center gap-2 hover:text-[#0a3a82]" href={"tel:" + phoneHref}><Phone aria-hidden="true" className="h-4 w-4 text-[#1e70b8]" />{phone}</a>}
              {email && <a className="inline-flex min-h-9 items-center gap-2 hover:text-[#0a3a82]" href={"mailto:" + email}><Mail aria-hidden="true" className="h-4 w-4 text-[#1e70b8]" />{email}</a>}
              {address && <p className="inline-flex min-h-9 items-center gap-2"><MapPin aria-hidden="true" className="h-4 w-4 shrink-0 text-[#1e70b8]" />{address}</p>}
              {workingHours && <p className="inline-flex min-h-9 items-center gap-2 whitespace-pre-line"><Clock3 aria-hidden="true" className="h-4 w-4 shrink-0 text-[#1e70b8]" />{workingHours}</p>}
              <a className="inline-flex min-h-9 items-center gap-2 font-medium text-[#0a3a82] hover:text-[#1e70b8]" href={getDirectionsUrl(address)} target="_blank" rel="noopener noreferrer">Yol tarifi alın <ArrowRight aria-hidden="true" className="h-4 w-4" /></a>
            </div>
          </div>
          <Link href="/randevu-al" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-md bg-[#0a3a82] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#174f9d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e7fd0]">
            Randevu talep edin <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      </section>

    </main>
  );
}
