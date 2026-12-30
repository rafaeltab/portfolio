"use client";

import { Container } from "../components/container";
import { GitThread, ThreadElement } from "../components/thread/gitThread";
import { useRef } from "react";
import { HeroSection } from "../components/heroSection";
import Balancer from "react-wrap-balancer";
import { Card, CardCluster } from "../components/card";
import { Inter } from "next/font/google";
import { TechCloud } from "../components/techcloud";
import Image from "next/image";
import kurabuScreenshot from "../../public/KurabuScreenshot.png";
import { ProgressCard } from "@/components/progressCard";
import { Badge } from "@/components/badge";
import { FeatureFlagged } from "@/components/featureFlag";
import { InspireGrid } from "@/components/inspireGrid";

const inter = Inter({
  subsets: ["latin"],
  weight: "500",
});

type SectionColor = {
  hoverColor: string;
};
const sectionColors: SectionColor[] = [
  {
    hoverColor: "rgba(239,68,68,0.30)",
  },
  {
    hoverColor: "rgba(34,197,94,0.30)",
  },
  {
    hoverColor: "rgba(59,130,246,0.30)",
  },
];

export default function Home() {
  const threadElements = [
    {
      relativeTo: useRef<HTMLDivElement | null>(null),
      kind: "commit",
      color: "rgb(239,68,68)",
      beforeGradient: [],
      afterGradient: ["rgb(239,68,68)"],
    },
    {
      relativeTo: useRef<HTMLDivElement | null>(null),
      kind: "commit",
      color: "rgb(34,197,94)",
      beforeGradient: ["rgb(34,197,94)"],
      afterGradient: ["rgb(34,197,94)"],
    },
    {
      relativeTo: useRef<HTMLDivElement | null>(null),
      kind: "commit",
      color: "rgb(59,130,246)",
      beforeGradient: ["rgb(59,130,246)"],
      afterGradient: [],
    },
  ] satisfies ThreadElement[];

  return (
    <div className="items-center justify-center">
      <Container>
        <GitThread thread={threadElements} />
        <HeroSection />
        <LearnSection
          threadElement={threadElements[0]}
          sectionColor={sectionColors[0]}
        />
        <PracticeSection
          threadElement={threadElements[1]}
          sectionColor={sectionColors[1]}
        />
        <section aria-labelledby="inspire-heading">
          <div className="pl-20">
            <h2
              // eslint-disable-next-line react-hooks/refs
              ref={threadElements[2].relativeTo}
              id="inspire-heading"
              className="text-2xl mb-4"
            >
              Inspire
            </h2>
            <h3 className="text-4xl tracking-normal w-3/4">
              <Balancer>
                <span className={"text-blue-500"}>
                  Empowering the Engineering Community.
                </span>
                &nbsp; I share knowledge and experience to inspire fellow
                engineers. Through teaching and mentoring, I enrich their
                journeys and deepen my understanding, fostering growth and
                expertise.
              </Balancer>
            </h3>
          </div>
          <FeatureFlagged flag="homeInspireCluster" default>
            <InspireGrid color={sectionColors[2].hoverColor} />
          </FeatureFlagged>
        </section>
      </Container>
    </div>
  );
}

const TECH_BADGES = {
  typescript: { variant: "teal", label: "TypeScript" },
  effect: { variant: "purple", label: "Effect" },
  react: { variant: "blue", label: "React" },
  fastify: { variant: "orange", label: "Fastify" },
  graphql: { variant: "red", label: "GraphQL" },
  nats: { variant: "lime", label: "NATS" },
  openSearch: { variant: "yellow", label: "OpenSearch" },
  openTelemetry: { variant: "green", label: "OpenTelemetry" },
  ddd: { variant: "orange", label: "DDD" },
  rust: { variant: "blue", label: "Rust" },
  eventSourcing: { variant: "red", label: "Event sourcing" },
  kurrentDb: { variant: "yellow", label: "KurrentDB" },
  redis: { variant: "purple", label: "Redis" },
  kafka: { variant: "green", label: "Kafka" },
  grpc: { variant: "lime", label: "gRPC" },
  kubernetes: { variant: "red", label: "Kubernetes" },
} as const;

function TechBadge({ tech }: { tech: keyof typeof TECH_BADGES }) {
  const { variant, label } = TECH_BADGES[tech];
  return <Badge variant={variant} label={label} />;
}

function PracticeSection({
  threadElement,
  sectionColor,
}: {
  threadElement: ThreadElement;
  sectionColor: SectionColor;
}) {
  return (
    <>
      <div className="pl-20">
        {/* eslint-disable-next-line react-hooks/refs */}
        <h2 ref={threadElement.relativeTo} className="text-2xl mb-4">
          Practice
        </h2>
        <h3 className="text-4xl tracking-normal w-3/4">
          <Balancer>
            <span className={"text-green-500"}>
              Putting Knowledge into Action.
            </span>
            &nbsp; I&apos;ve harnessed the power of hands-on experience to
            solidify my skills, honing them into tools I use to craft
            exceptional solutions and drive continuous improvement.
          </Balancer>
        </h3>
      </div>
      <FeatureFlagged flag="homePracticeCluster" default>
        <CardCluster>
          <Card className="row-span-2" color={sectionColor.hoverColor}>
            <Card.MainText>
              Search and track anime using{" "}
              <span className="text-green-500 font-bold">Kurabu</span>.
            </Card.MainText>
            <div className="flex-1 z-20 mb-8">
              <div className="max-w-96 mx-auto my-4 p-4 dark:bg-neutral-900 bg-neutral-100 rounded-2xl dark:shadow-neutral-700 shadow-neutral-500 shadow-md">
                <Image
                  src={kurabuScreenshot}
                  alt="Search page of the app, kurabu, with 'slime' in the search bar."
                  className="rounded-2xl"
                />
              </div>
            </div>
            <Card.ContinueButton>Learn more about Kurabu</Card.ContinueButton>
          </Card>
          <Card className="" color={sectionColor.hoverColor}>
            <Card.MainText>
              <span className="text-green-500 font-bold">4+</span> years of
              professional experience
            </Card.MainText>
            <div className="w-1/2 mx-auto mt-8 mb-8 flex-1 z-20">
              <ol className="list-decimal font-bold text-xl">
                <li className="text-green-500">ASP.NET</li>
                <li className="text-green-500">Typescript</li>
                <li className="text-green-400">Angular</li>
                <li className="text-neutral-500">Flutter</li>
                <li className="text-neutral-600">Rust</li>
                <li className="text-neutral-700">...</li>
              </ol>
            </div>
            <Card.ContinueButton>
              Discover all professional experience
            </Card.ContinueButton>
          </Card>
          <Card color={sectionColor.hoverColor}>
            <Card.MainText>Practice projects</Card.MainText>
            <div className="w-full mx-auto mt-8 mb-8 flex-1 z-20">
              <div className="m-2 p-4 dark:bg-neutral-900 bg-neutral-100 rounded-md hover:scale-105 transition-transform duration-75">
                <h3 className="font-semibold">WallpaperDB</h3>
                <p className="mb-2">Event-driven wallpaper platform.</p>
                <div className="text-sm flex flex-row flex-wrap gap-2">
                  <TechBadge tech="typescript" />
                  <TechBadge tech="effect" />
                  <TechBadge tech="react" />
                  <TechBadge tech="fastify" />
                  <TechBadge tech="graphql" />
                  <TechBadge tech="nats" />
                  <TechBadge tech="openSearch" />
                  <TechBadge tech="openTelemetry" />
                </div>
              </div>

              <div className="m-2 p-4 dark:bg-neutral-900 bg-neutral-100 rounded-md hover:scale-105 transition-transform duration-75">
                <h3 className="font-semibold">Porti</h3>
                <p className="mb-2">Source control service.</p>
                <div className="text-sm flex flex-row flex-wrap gap-2">
                  <TechBadge tech="ddd" />
                  <TechBadge tech="rust" />
                  <TechBadge tech="eventSourcing" />
                  <TechBadge tech="openTelemetry" />
                  <TechBadge tech="kurrentDb" />
                </div>
              </div>

              <div className="m-2 p-4 dark:bg-neutral-900 bg-neutral-100 rounded-md hover:scale-105 transition-transform duration-75">
                <h3 className="font-semibold">Messaging system</h3>
                <p className="mb-2">Microservice messaging system.</p>
                <div className="text-sm flex flex-row flex-wrap gap-2">
                  <TechBadge tech="redis" />
                  <TechBadge tech="rust" />
                  <TechBadge tech="typescript" />
                  <TechBadge tech="kafka" />
                  <TechBadge tech="grpc" />
                  <TechBadge tech="kubernetes" />
                </div>
              </div>
            </div>
            <Card.ContinueButton>
              Discover more practice projects
            </Card.ContinueButton>
          </Card>
        </CardCluster>
      </FeatureFlagged>
    </>
  );
}

function LearnSection({
  threadElement,
  sectionColor,
}: {
  threadElement: ThreadElement;
  sectionColor: SectionColor;
}) {
  return (
    <section aria-labelledby="learn-heading">
      <div id="learn" className="scroll-mt-16 pl-20">
        <h2
          // eslint-disable-next-line react-hooks/refs
          ref={threadElement.relativeTo}
          id="learn-heading"
          className="text-2xl mb-4"
        >
          Learn
        </h2>
        <h3 className="text-4xl tracking-normal w-3/4">
          <Balancer>
            <span className={"text-red-500"}>
              Embark on my transformative learning journey.
            </span>
            &nbsp; Explore the breadth of knowledge and expertise I&apos;ve
            acquired, where each lesson has fueled my passion for continuous
            growth and innovation.
          </Balancer>
        </h3>
      </div>
      <div id="learn-grid" className="scroll-mt-16">
        <FeatureFlagged flag="homeLearnCluster" default>
          <CardCluster>
            <Card className="row-span-2" color={sectionColor.hoverColor}>
              <Card.MainText>
                Learned <span className="text-red-500 font-bold">20+</span>{" "}
                technologies
              </Card.MainText>
              <div className="flex-1 z-20 mb-8">
                <TechCloud font={inter} />
              </div>
              <Card.ContinueButton>Explore the technologies</Card.ContinueButton>
            </Card>
            <Card color={sectionColor.hoverColor}>
              <Card.MainText>
                Learned <span className="text-red-500 font-bold">10+</span>{" "}
                programming languages
              </Card.MainText>
              <div className="w-1/2 mx-auto mt-8 mb-8 flex-1 z-20">
                <ol className="list-decimal font-bold text-xl">
                  <li className="text-red-500">C#</li>
                  <li className="text-red-500">TypeScript</li>
                  <li className="text-red-400">Dart</li>
                  <li className="text-neutral-500">Java</li>
                  <li className="text-neutral-600">Rust</li>
                  <li className="text-neutral-700">...</li>
                </ol>
              </div>
              <Card.ContinueButton>
                Discover all programming languages
              </Card.ContinueButton>
            </Card>
            <Card color={sectionColor.hoverColor}>
              <Card.MainText>Learning paths</Card.MainText>
              <div className="w-full 2xl:w-2/3 lg:w-4/5 mx-auto mt-8 mb-8 flex-1 z-20">
                <ProgressCard progress={3} text="Networking" />
                <ProgressCard progress={5} text="Programming" />
                <ProgressCard progress={3} text="Artificial Intelligence" />
                <ProgressCard progress={4} text="Agentic engineering" />
                <ProgressCard progress={4} text="System Design" />
                <ProgressCard progress={2} text="Platform Engineering" />
                <ProgressCard progress={3} text="Ethical Hacking" />
              </div>
              <Card.ContinueButton>
                Discover all learning paths
              </Card.ContinueButton>
            </Card>
          </CardCluster>
        </FeatureFlagged>
      </div>
    </section>
  );
}
