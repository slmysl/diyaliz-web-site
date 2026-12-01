import Image from "next/image";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { ArrowUpRight, HeartPulse, Stethoscope, UserRound } from "lucide-react";
import { getPublishedDoctors as loadPublishedDoctors } from "@/lib/server-data";
import { createPageMetadata } from "@/lib/site-seo";

export const instant = false;

export const metadata = createPageMetadata({
  title: "Doktorlarımız | Afyon Can Diyaliz",
  description: "Afyon Can Diyaliz doktorlarını ve uzmanlık alanlarını inceleyin.",
  path: "/doktorlar",
});

async function getPublishedDoctors() {
  try {
    return await loadPublishedDoctors();
  } catch (error) {
    unstable_rethrow(error);
    console.error("Published doctor profiles could not be loaded:", error);
    return null;
  }
}

function DoctorCard({
  doctor,
}: {
  doctor: NonNullable<Awaited<ReturnType<typeof getPublishedDoctors>>>[number];
}) {
  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-blue-100 bg-white shadow-sm shadow-blue-950/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-950/10">
      <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-br from-[#eaf4fd] via-[#f7fbff] to-[#dcecf9]">
        {doctor.imageUrl ? (
          <Image
            src={doctor.imageUrl}
            alt={doctor.name}
            fill
            unoptimized
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
            className="object-cover object-top transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="flex h-24 w-24 items-center justify-center rounded-full border border-white/80 bg-white/80 text-[#1e7fd0] shadow-lg shadow-blue-950/5">
              <UserRound aria-hidden="true" className="h-12 w-12" strokeWidth={1.4} />
            </span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0a2a5e]/15 to-transparent" />
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#1e7fd0]">
          <Stethoscope aria-hidden="true" className="h-4 w-4" />
          Hekim kadromuz
        </p>
        <h2 className="mt-3 break-words text-xl font-extrabold leading-7 text-[#0a2a5e]">{doctor.name}</h2>
        <p className="mt-1 text-sm font-semibold leading-6 text-[#1e7fd0]">{doctor.title}</p>
        {doctor.specialty && (
          <p className="mt-3 inline-flex w-fit max-w-full items-center gap-2 rounded-full bg-[#eef6fd] px-3 py-1.5 text-xs font-semibold text-[#0a3a82]">
            <HeartPulse aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="break-words">{doctor.specialty}</span>
          </p>
        )}
        {doctor.bio && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="line-clamp-3 text-sm leading-6 text-slate-600">{doctor.bio}</p>
            <details className="group/details mt-3">
              <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-sm font-bold text-[#0a3a82] transition hover:text-[#1e7fd0] [&::-webkit-details-marker]:hidden">
                Detayları gör
                <ArrowUpRight aria-hidden="true" className="h-4 w-4 transition-transform group-open/details:rotate-45" />
              </summary>
              <p className="mt-3 text-sm leading-6 text-slate-600">{doctor.bio}</p>
            </details>
          </div>
        )}
      </div>
    </article>
  );
}

export default async function DoctorsPage() {
  const doctors = await getPublishedDoctors();

  return (
    <main className="min-h-screen bg-white text-slate-800">
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-[#f2f8fe] via-white to-[#eaf5fc] px-5 py-12 sm:py-16 lg:px-8 lg:py-20">
        <div aria-hidden="true" className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-sky-200/35 blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-blue-100/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12">
          <div className="max-w-3xl">
            <nav aria-label="İçerik yolu" className="text-sm font-medium text-slate-500">
              <Link href="/" className="transition hover:text-[#1e7fd0]">Ana Sayfa</Link>
              <span className="mx-2 text-slate-300">/</span>
              <span className="text-[#0a3a82]">Doktorlarımız</span>
            </nav>
            <span className="mt-7 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/85 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-[#1e7fd0] shadow-sm backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-cyan-500" />
              Hekim kadromuz
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-[#0a2a5e] sm:text-5xl lg:text-6xl">Doktorlarımız</h1>
            <p className="mt-4 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
              Sağlığınız için bilgi ve deneyimleriyle yanınızda olan hekimlerimiz.
            </p>
          </div>
          <div aria-hidden="true" className="hidden h-36 w-36 items-center justify-center rounded-[2rem] border border-white bg-white/80 text-[#0a3a82] shadow-xl shadow-blue-950/5 ring-1 ring-blue-100/80 md:flex lg:h-44 lg:w-44">
            <span className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-br from-[#eaf4fd] to-white text-[#1e7fd0] lg:h-28 lg:w-28">
              <Stethoscope className="h-12 w-12 lg:h-14 lg:w-14" strokeWidth={1.5} />
            </span>
          </div>
        </div>
      </section>

      <section className="px-5 py-12 sm:py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          {doctors === null ? (
            <div role="status" className="rounded-3xl border border-amber-200 bg-amber-50 px-6 py-10 text-center">
              <p className="text-base font-bold text-[#0a2a5e]">Doktor profilleri şu anda görüntülenemiyor.</p>
              <p className="mt-2 text-sm leading-6 text-slate-600">Lütfen daha sonra tekrar deneyin.</p>
            </div>
          ) : doctors.length > 0 ? (
            <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {doctors.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} />)}
            </div>
          ) : (
            <div className="mx-auto max-w-3xl rounded-[2rem] border border-dashed border-blue-200 bg-gradient-to-br from-[#f7fbff] to-white px-6 py-10 text-center shadow-sm sm:px-10 sm:py-14">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eaf4fd] text-[#1e7fd0]">
                <Stethoscope aria-hidden="true" className="h-8 w-8" strokeWidth={1.6} />
              </span>
              <h2 className="mt-5 text-xl font-extrabold text-[#0a2a5e] sm:text-2xl">Henüz yayınlanmış doktor profili bulunmuyor</h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-slate-600 sm:text-base">
                Doktor profilleri yayımlandığında bu alanda görüntülenecektir.
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
