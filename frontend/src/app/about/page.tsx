import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { PageHero } from "@/components/shared/PageHero";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { FinalCta } from "@/components/shared/FinalCta";
import { TrainerCard } from "@/components/shared/TrainerCard";
import { Reveal } from "@/components/shared/Reveal";
import { Button } from "@/components/shared/Button";
import { getTrainers, loadContent } from "@/services/content.service";
import { ContentNotice } from "@/components/shared/ContentNotice";
import { ContentImage } from "@/components/shared/ContentImage";

export const metadata: Metadata = {
  title: "About",
  description: "Get to know the Forge & Form approach to personal training, strength, movement, and everyday wellness in Portland.",
};

export const revalidate = 300;

export default async function AboutPage() {
  const trainerResult = await loadContent(getTrainers());
  const trainers = trainerResult.items;
  return (
    <>
      <PageHero eyebrow="A stronger way forward" title="Built around you." description="Get to know our personal approach to strength, movement, and everyday wellness." image="https://res.cloudinary.com/jdemi462/image/upload/v1796240533/h6.jpg" imageAlt="A team of trainers and members together" imagePosition="center 20%" />
      <section className="content-section section-light">
        <div className="shell split-story">
          <Reveal className="split-story__image"><ContentImage src="https://res.cloudinary.com/jdemi462/image/upload/v1796240515/a2.jpg" alt="Members encouraging one another during a workout" sizes="(max-width: 800px) 90vw, 45vw" className="cover-image" /></Reveal>
          <Reveal className="split-story__copy" delay={0.1}>
            <p className="eyebrow">Our story</p>
            <h2>Strength is a starting point.</h2>
            <p>Forge & Form is built around a simple idea: training should help you feel more capable in your everyday life. It can start with one goal, one session, or simply a conversation about what you need.</p>
            <p>Here, coaching is personal, movement is purposeful, and progress is measured by more than a number.</p>
            <Button href="/book-consultation" variant="outline">Start a conversation <ArrowUpRight size={16} /></Button>
          </Reveal>
        </div>
      </section>
      <section className="manifesto manifesto--about">
        <div className="shell manifesto__inner manifesto__inner--about">
          <div className="manifesto__copy">
            <p className="eyebrow">Our philosophy</p>
            <h2>Strength is more than lifting heavier. It’s confidence, consistency, mobility, and long-term wellness.</h2>
            <p className="manifesto__text">We make space for the whole picture: where you’re beginning, what you’re working toward, and how training can support the life you want to lead.</p>
          </div>
          <div className="manifesto__image">
            <ContentImage src="https://res.cloudinary.com/jdemi462/image/upload/v1796240535/h8.jpg" alt="A coach helping a member during a strength training session" sizes="(max-width: 800px) 90vw, 45vw" className="cover-image" />
          </div>
        </div>
      </section>
      <section className="content-section section-paper">
        <div className="shell">
          <SectionHeading eyebrow="What we’re here to do" title="A mission rooted in everyday progress." />
          <div className="card-list" style={{ marginTop: 42 }}>
            <article className="info-card"><span>OUR MISSION</span><h3>Make coaching personal.</h3><p>Offer thoughtful training and a welcoming environment where people can build strength and confidence at their own pace.</p></article>
            <article className="info-card"><span>OUR VISION</span><h3>Wellness that lasts.</h3><p>Help more people find sustainable movement and habits that support them beyond the studio.</p></article>
            <article className="info-card"><span>OUR PROMISE</span><h3>Keep listening.</h3><p>Stay curious about each person’s goals and adapt the work as life and priorities change.</p></article>
          </div>
        </div>
      </section>
      <section className="content-section section-light">
        <div className="shell">
          <SectionHeading eyebrow="How we coach" title="Simple, considered, personal." />
          <div className="card-list" style={{ marginTop: 42 }}>
            {[
              ["01", "Listen first", "We learn what matters to you before a plan takes shape."],
              ["02", "Build with intention", "Your training fits your experience, priorities, and real-world schedule."],
              ["03", "Adjust as you grow", "We check in, recognize progress, and make changes when you need them."],
            ].map(([n, title, copy]) => <article className="info-card" key={n}><span>{n}</span><h3>{title}</h3><p>{copy}</p></article>)}
          </div>
        </div>
      </section>
      <section className="content-section section-paper">
        <div className="shell">
          <div className="section-topline"><SectionHeading eyebrow="Meet the team" title="Meet the coaches." /></div>
          {trainerResult.error
            ? <ContentNotice message={`Trainers could not be loaded: ${trainerResult.error}`} error />
            : trainers.length
              ? <div className="trainer-grid">{trainers.map((trainer, index) => <Reveal key={trainer.id ?? trainer.slug} delay={index * .06}><TrainerCard trainer={trainer} index={index} /></Reveal>)}</div>
              : <ContentNotice message="No trainer profiles are currently available." />}
        </div>
      </section>
      <FinalCta />
    </>
  );
}
