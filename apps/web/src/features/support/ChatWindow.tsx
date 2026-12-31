"use client";
import { OnusSyncProvider, type OnusSyncConfig } from "@onussync/react";
import { type ComposerProps, DefaultComposer, FloatingChat, type FloatingChatHandle, type FloatingChatProps } from "@onussync/react/ui";
import { type Ref, useState } from "react";
import { brand } from "@/config/brand";
import { LangSwitch, useLang } from "@/features/learn";
import { hasPrivateDetails, notSent, publicChatId } from "./words";

// The colours of globals.css. The SDK sets its styles inline and mixes no CSS variables into them.
const ink = "#242320", line = "#dedbd1", orange = "#ff703b";
const look = {
  theme: {
    colors: {
      primary: ink, userBubble: ink, background: "#ffffff", surface: "#faf6eb", surfaceElevated: "#ffffff", border: line,
      textPrimary: ink, textSecondary: "#605e56", assistantBubble: "#f1ede1", assistantText: ink, operatorBubble: "#fff1c9", operatorText: ink,
    },
    radii: { sm: 10, md: 14 },
    typography: { fontFamily: "inherit", fontSizeMd: 16, lineHeightMd: 25, fontWeightSemibold: 600 },
  },
  branding: { launcherBackground: orange, launcherColor: ink, headerBackground: ink, headerColor: "#ffffff", titleColor: "#ff966d", headerAccent: orange },
  placement: { zIndex: 40 }, // above the page and the lesson tutor
} satisfies FloatingChatProps;

const words = {
  en: {
    title: `${brand.name} support`,
    intro: [
      `An AI assistant or a person from ${brand.parent} answers here. AI answers can be wrong, and a person may take time to reply.`,
      "Messages go to OnusSync, our support service, which keeps them so that we can reply and passes them to its AI provider for AI answers. Do not share your name, contact details, passwords or payment details.",
      "This device remembers the chat until you end it or sign out. Do not start one on a shared device.",
    ],
    failed: "The chat can't be reached now. Try again, or write to us.",
    strings: {
      openChatLabel: "Open support chat", unreadLabel: "new", readyStatus: `Ask us anything about ${brand.name}`, composerPlaceholder: "Message…",
      emptyTitle: "Write your question", emptySubtitle: "An AI assistant or our team answers. You can ask for a person at any time.",
    },
  },
  ta: {
    title: `${brand.name} உதவி`,
    intro: [
      `AI உதவியாளர் அல்லது ${brand.parent} குழுவைச் சேர்ந்தவர் பதிலளிப்பார். AI பதில்கள் தவறாக இருக்கலாம். குழுவின் பதில் வர நேரம் ஆகலாம்.`,
      "உங்கள் செய்திகள் எங்கள் உதவிச் சேவையான OnusSync-இல் சேமிக்கப்படும். AI பதில்களுக்காக அதன் AI சேவைக்கும் அனுப்பப்படும். பெயர், தொடர்பு விவரங்கள், கடவுச்சொல் அல்லது கட்டண விவரங்களைப் பகிர வேண்டாம்.",
      "நீங்கள் முடிக்கும் வரை அல்லது வெளியேறும் வரை இந்தச் சாதனம் அரட்டையை நினைவில் வைத்திருக்கும். பிறருடன் பகிரும் சாதனத்தில் தொடங்க வேண்டாம்.",
    ],
    failed: "இப்போது அரட்டையை இணைக்க முடியவில்லை. மீண்டும் முயலவும் அல்லது எங்களுக்கு எழுதவும்.",
    strings: {
      openChatLabel: "உதவி அரட்டையைத் திறக்கவும்", unreadLabel: "புதியவை", readyStatus: `${brand.name} பற்றி எங்களிடம் கேளுங்கள்`, composerPlaceholder: "செய்தி…",
      emptyTitle: "உங்கள் கேள்வியை எழுதவும்", emptySubtitle: "AI உதவியாளர் அல்லது எங்கள் குழு பதிலளிக்கும். எப்போது வேண்டுமானாலும் குழுவினரிடம் பேசக் கேட்கலாம்.",
      handoffPendingNotice: "குழு விரைவில் பதிலளிக்கும்.",
    },
  },
};

/** Keeps contact and payment details out of the chat. The server refuses them too. */
function Composer(props: ComposerProps) {
  const lang = useLang();
  const [refused, setRefused] = useState(false);
  // OnusSync's own placeholder has one language.
  const placeholder = props.isClosed || props.isOffline ? props.placeholder : props.strings.composerPlaceholder;
  return (
    <>
      {refused && hasPrivateDetails(props.value) && <p role="alert" className="chat-refused">{notSent[lang]}</p>}
      <DefaultComposer {...props} placeholder={placeholder} onSend={() => {
        const no = hasPrivateDetails(props.value);
        setRefused(no);
        if (!no) props.onSend();
      }} />
    </>
  );
}
const components = { Composer };

export function ChatWindow({ chat }: { chat: Ref<FloatingChatHandle> }) {
  const lang = useLang();
  const say = words[lang];
  const [config] = useState<OnusSyncConfig>(() => ({
    // This site's own server checks the account, then passes the call on (server.ts).
    baseUrl: `${location.origin}/support-chat`,
    publicAppId: publicChatId,
    // Sleeping staging services take about a minute to answer, the AI one included.
    timeoutMs: 30_000,
    sendTimeoutMs: 90_000,
    allowInsecureHttp: location.protocol === "http:", // only this site itself, on a developer's machine
  }));
  return (
    // Nothing is stored or sent to OnusSync before the person presses Start.
    <OnusSyncProvider config={config} autoInitialize={false}>
      <div lang={lang}>
        <FloatingChat
          {...look}
          ref={chat}
          requireStart
          intro={<div className="chat-intro"><LangSwitch />{say.intro.map((p) => <p key={p}>{p}</p>)}</div>}
          fallback={<><p>{say.failed}</p><a href={`mailto:${brand.email}`}>{brand.email}</a></>}
          title={say.title}
          logo=""
          locale={lang}
          strings={say.strings}
          welcomeMessage={say.strings.emptySubtitle}
          suggestedQuestions={[]}
          components={components}
          showHistoryButton={false}
        />
      </div>
    </OnusSyncProvider>
  );
}
