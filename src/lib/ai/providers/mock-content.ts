import type { ModeId } from "@/lib/constants";

function clean(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, 220);
}

function isHindi(text: string) {
  return /[\u0900-\u097F]/.test(text);
}

function generalAnswer(message: string, deep: boolean, hindi: boolean) {
  if (hindi) {
    return `मैं इसे एक साफ़ योजना में बदल सकता हूँ।

**आपका सवाल:** ${clean(message)}

### पहले लक्ष्य साफ़ करें
1. तय करें कि आप वास्तव में क्या नतीजा चाहते हैं — "सब ठीक करना" नहीं, बल्कि एक ठोस परिणाम।
2. जो चीज़ें पहले से तय हैं, उन्हें अलग लिखें। बाकी को छोटे कदमों में तोड़ें।
3. आज केवल पहला 15–20 मिनट का कदम चुनें।

### एक व्यावहारिक कदम
> अगले 24 घंटे में सिर्फ़ एक छोटा काम पूरा करें। इससे मन में स्पष्टता आती है और आगे बढ़ना आसान होता है।

अगर आप बताएं कि समय कितना है और सबसे बड़ी रुकावट क्या है, तो मैं इसे और व्यक्तिगत बना सकता हूँ।${
      deep
        ? "\n\n### गहराई से\n- **जोखिम:** बहुत ज़्यादा काम एक साथ लेने से थकान बढ़ती है।\n- **विकल्प:** काम को 3 हिस्सों में बाँटें — ज़रूरी, उपयोगी, और बाद में।\n- **सफलता का संकेत:** अगले सप्ताह एक काम पूरा होना।"
        : ""
    }`;
  }

  return `Here's a clear way to move this forward.

**You asked:** ${clean(message)}

### Start with the outcome
1. **Name the result** you actually want — not "get organized," but something you can see.
2. **Separate what is fixed** (time, money, other people's decisions) from what you can choose.
3. **Pick one small next step** you can finish in 20–30 minutes.

### A simple plan
- **Today:** write down the desired outcome in one sentence.
- **This week:** finish the smallest visible piece of it.
- **Then:** review what changed before adding more.

> Progress usually comes from a smaller, clearer commitment — not a more complicated plan.

If you tell me how much time you have and what has been getting in the way, I can turn this into a specific plan for your situation.${
    deep
      ? "\n\n### Going deeper\n- **Assumptions to test:** what must be true for this plan to work?\n- **Trade-off:** doing everything at once feels productive but usually slows you down.\n- **Checkpoint:** after seven days, ask “what got easier?” and adjust one thing."
      : ""
  }`;
}

function codeAnswer(message: string, deep: boolean, hindi: boolean) {
  if (hindi) {
    return `यहाँ इस कोड अनुरोध को संभालने का एक व्यावहारिक तरीका है।

**आपका अनुरोध:** ${clean(message)}

\`\`\`ts
type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: Error };

export async function safeFetch<T>(
  url: string,
  init?: RequestInit,
): Promise<Result<T>> {
  try {
    const response = await fetch(url, init);
    if (!response.ok) {
      return {
        ok: false,
        error: new Error(\`Request failed with status \${response.status}\`),
      };
    }
    return { ok: true, value: (await response.json()) as T };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error("Unknown error"),
    };
  }
}
\`\`\`

### डिबग चेकलिस्ट
1. सबसे छोटे इनपुट से समस्या दोहराएँ।
2. असली वैल्यू और उसका टाइप लॉग करें — सिर्फ़ "फेल हुआ" नहीं।
3. सीमा जाँचें: रिक्वेस्ट, रिस्पॉन्स, पार्सिंग या रेंडरिंग।
4. ठीक करने से पहले एक रिग्रेशन टेस्ट जोड़ें।

सटीक एरर, फेल होने वाला फंक्शन और अपेक्षित परिणाम भेजें, तो मैं इसे और सटीक बना सकता हूँ।${
      deep
        ? "\n\n### गहराई से\n- अपेक्षित विफलताओं (गलत इनपुट, 404) को अप्रत्याशित विफलताओं (नेटवर्क, 500) से अलग रखें।\n- एरर चुपचाप निगलें नहीं; उपयोगी संदेश दिखाएँ और तकनीकी विवरण लॉग में रखें।\n- प्रोडक्शन से पहले जनरेट किए गए कोड की सुरक्षा, वैलिडेशन और टेस्ट जाँचें।"
        : ""
    }`;
  }

  const lower = message.toLowerCase();
  if (lower.includes("python")) {
    return `Here's a small Python pattern that is useful for this kind of problem.

**Your request:** ${clean(message)}

\`\`\`python
from dataclasses import dataclass

@dataclass
class RetryPolicy:
    attempts: int = 3

    def run(self, operation):
        last_error = None
        for attempt in range(1, self.attempts + 1):
            try:
                return operation()
            except Exception as exc:
                last_error = exc
                print(f"attempt {attempt} failed: {exc}")
        raise last_error

# usage
result = RetryPolicy().run(lambda: fetch_data())
\`\`\`

### Why this shape works
- The retry behavior lives in one place.
- The caller stays focused on the actual work.
- You can add logging, backoff, or metrics without rewriting the call site.

### Next step
Wrap the specific operation that is failing and add a test for the failure path first.${
      deep
        ? "\n\n### Production notes\n- Add exponential backoff with jitter.\n- Only retry idempotent operations.\n- Log the attempt count and final error with a request ID."
        : ""
    }`;
  }

  if (lower.includes("react")) {
    return `Here's a compact React pattern you can adapt.

**Your request:** ${clean(message)}

\`\`\`tsx
import { useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
\`\`\`

\`\`\`tsx
function SearchBox() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query);

  useEffect(() => {
    if (!debouncedQuery) return;
    // fetch results here
  }, [debouncedQuery]);

  return (
    <input
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      placeholder="Search..."
    />
  );
}
\`\`\`

### What to check
- The cleanup function prevents stale timers.
- The hook stays generic and testable.
- Keep the dependency array honest.

If you paste the exact error or component, I can point to the failing line.${
      deep
        ? "\n\n### Trade-offs\n- A debounce delays feedback. For instant local filtering, skip it.\n- For server search, combine this with an abort controller so old requests cannot overwrite new results."
        : ""
    }`;
  }

  return `Here's a practical way to approach this code request.

**Your request:** ${clean(message)}

\`\`\`ts
type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: Error };

export async function safeFetch<T>(
  url: string,
  init?: RequestInit,
): Promise<Result<T>> {
  try {
    const response = await fetch(url, init);
    if (!response.ok) {
      return {
        ok: false,
        error: new Error(\`Request failed with status \${response.status}\`),
      };
    }
    return { ok: true, value: (await response.json()) as T };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error : new Error("Unknown error"),
    };
  }
}
\`\`\`

### Debug checklist
1. Reproduce the issue with the smallest possible input.
2. Log the actual value and its type — not just "it failed."
3. Check the boundary: request, response, parsing, or rendering.
4. Add a regression test before fixing the bug.

Send the exact error, the failing function, and what you expected to happen, and I can narrow it down.${
    deep
      ? "\n\n### Going deeper\n- Separate expected failures (bad input, 404) from unexpected failures (network, 500).\n- Do not swallow errors silently; surface a useful message and keep the technical detail in logs.\n- Review generated code for security, validation, and tests before production."
      : ""
  }`;
}

function cookAnswer(message: string, deep: boolean, hindi: boolean) {
  if (hindi) {
    return `आइए जो आपके पास है उससे कुछ अच्छा बनाएँ।

**आपकी रसोई का नोट:** ${clean(message)}

## झटपट पैंट्री बाउल
**समय:** 20 मिनट · **मात्रा:** 2 लोग

| सामग्री | मात्रा | विकल्प |
|---|---|---|
| चावल या कोई अनाज | 1 कप पका हुआ | क्विनोआ, मिलेट या ब्रेड |
| अंडे या पनीर | 2 अंडे / 150 ग्राम | टोफू या छोले |
| प्याज़ | 1 छोटा | हरा प्याज़ |
| पालक या हरी सब्ज़ी | 2 मुट्ठी | फ्रोज़न मटर |
| तेल | 1 बड़ा चम्मच | मक्खन या घी |
| नमक, काली मिर्च, मिर्च | स्वाद अनुसार | जीरा, पाप्रिका |

### बनाने का तरीका
1. मध्यम आँच पर तेल गरम करें। प्याज़ डालकर नरम होने तक पकाएँ।
2. हरी सब्ज़ी और एक चुटकी नमक डालें। 2–3 मिनट पकाएँ।
3. सब्ज़ी एक तरफ़ करें, अंडे या पनीर डालें और स्क्रैम्बल करें।
4. पका हुआ अनाज मिलाएँ, स्वाद देखें और मसाला ठीक करें।
5. नींबू हो तो ऊपर से निचोड़ें।

### अपने हिसाब से बदलें
- **ज़्यादा प्रोटीन:** बीन्स, चिकन या एक और अंडा जोड़ें।
- **ज़्यादा फाइबर:** कद्दूकस गाजर या मटर जोड़ें।
- **कम समय:** बचा हुआ चावल और फ्रोज़न हरी सब्ज़ी इस्तेमाल करें।

> खाद्य सुरक्षा: बचा हुआ खाना अच्छी तरह गरम करें और दो घंटे के भीतर फ्रिज में रखें।${
      deep
        ? "\n\n### हफ्ते की योजना\n- रविवार को अनाज का डबल बैच पका लें।\n- सब्ज़ियाँ अलग तैयार रखें ताकि कुरकुरी रहें।\n- एक ही बेस से स्टिर-फ्राई, सलाद बाउल और सूप बनाएँ।"
        : ""
    }`;
  }

  return `Let's turn what you have into something good.

**Your kitchen note:** ${clean(message)}

## Quick pantry bowl
**Time:** 20 minutes · **Serves:** 2

| Ingredient | Amount | Swap |
|---|---|---|
| Rice or any grain | 1 cup cooked | Quinoa, millet, or bread |
| Eggs or paneer | 2 eggs / 150 g | Tofu or chickpeas |
| Onion | 1 small | Spring onion |
| Spinach or greens | 2 handfuls | Frozen peas |
| Oil | 1 tbsp | Butter or ghee |
| Salt, pepper, chilli | To taste | Cumin, paprika |

### Steps
1. Warm the oil in a pan over medium heat. Add sliced onion and cook until soft.
2. Add the greens and a pinch of salt. Cook for 2–3 minutes.
3. Push the vegetables to one side, add the eggs or paneer, and scramble until just set.
4. Fold in the cooked grain, taste, and adjust the seasoning.
5. Finish with lemon if you have it.

### Make it yours
- **More protein:** add beans, chicken, or a second egg.
- **More fibre:** add grated carrot or peas.
- **Less time:** use leftover rice and frozen greens.

> Food safety: reheat leftovers thoroughly and refrigerate within two hours.${
    deep
      ? "\n\n### Weekly plan idea\n- Cook a double batch of grains on Sunday.\n- Prep the vegetables separately so they stay crisp.\n- Use the same base for a stir-fry, a salad bowl, and a soup."
      : ""
  }`;
}

function earnAnswer(message: string, deep: boolean, hindi: boolean) {
  if (hindi) {
    return `आइए इसे व्यावहारिक और कम जोखिम वाला बनाएँ।

**आपकी शुरुआत:** ${clean(message)}

## 30-दिन का कमाई प्रयोग

| सप्ताह | ध्यान | परिणाम |
|---|---|---|
| 1 | ऐसा एक कौशल चुनें जो आप अपने आसपास के ज़्यादातर लोगों से बेहतर कर सकते हैं | एक पेज की पेशकश |
| 2 | 10 ऐसे लोगों से बात करें जिनके पास वह समस्या है | उनके शब्दों के नोट्स |
| 3 | एक छोटा सशुल्क या मुफ़्त पायलट पूरा करें | सिफ़ारिश + नतीजा |
| 4 | रेफ़रल माँगें और कीमत थोड़ी बढ़ाएँ | दोहराने योग्य अगला कदम |

### शुरुआती लोगों के लिए अच्छे विकल्प
- **पहले सेवा:** एडिटिंग, ट्यूशन, बेसिक डिज़ाइन, सोशल मीडिया सहायता, छोटे वेबसाइट काम।
- **बाद में प्रोडक्ट:** टेम्पलेट, गाइड या डिजिटल डाउनलोड, जब पता चले कि लोग क्या माँगते हैं।
- **मौजूदा पहुँच:** आपकी नौकरी, शौक, भाषा या समुदाय अक्सर किसी ट्रेंड से बेहतर शुरुआत होते हैं।

### सावधानियाँ
- "गारंटीड कमाई" के लिए पैसे न दें।
- ऐसी चीज़ों से बचें जो तय रिटर्न का वादा करें या लोगों को जोड़ने को कहें।
- कुछ छोड़ने से पहले छोटा पायलट शुरू करें।

> यह सामान्य योजना सहायता है, वित्तीय सलाह नहीं। अनुबंध, टैक्स और स्थानीय नियम किसी योग्य पेशेवर से जाँचें।${
      deep
        ? "\n\n### इसे ठोस बनाएँ\n- **पेशकश:** “मैं ___ दिनों में ___ के लिए ___ करूँगा।”\n- **प्रमाण:** एक पहले/बाद का उदाहरण या छोटे पायलट का नतीजा।\n- **आँकड़े:** बढ़ाने से पहले चार हफ्ते घंटे, आमदनी और खर्च ट्रैक करें।"
        : ""
    }`;
  }

  return `Let's make this realistic and low-risk.

**Your starting point:** ${clean(message)}

## A 30-day earning experiment

| Week | Focus | Deliverable |
|---|---|---|
| 1 | Pick one skill you can already do better than most people around you | One-page offer |
| 2 | Talk to 10 people who have the problem | Notes on their exact words |
| 3 | Deliver one small paid or free pilot | Testimonial + result |
| 4 | Ask for a referral and raise the price slightly | Repeatable next step |

### Good beginner options
- **Service first:** editing, tutoring, basic design, social media help, local errands, or fixing small websites.
- **Product later:** templates, guides, or digital downloads once you know what people ask for.
- **Use your current access:** your existing job, hobby, language, or community is usually a better starting point than a random trend.

### Guardrails
- Do not pay to "unlock" a guaranteed income opportunity.
- Avoid anything that promises fixed returns or asks you to recruit others.
- Start with a small pilot before quitting anything.

> This is general planning help, not financial advice. Verify contracts, taxes, and local rules with a qualified professional.${
    deep
      ? "\n\n### Make it concrete\n- **Offer:** “I will do ___ for ___ in ___ days for ___.”\n- **Proof:** one before/after example or a small pilot result.\n- **Numbers:** track hours, revenue, and costs for four weeks before deciding to scale."
      : ""
  }`;
}

function lifeAnswer(message: string, deep: boolean, hindi: boolean) {
  if (hindi) {
    return `आइए इसे हल्का और करने योग्य बनाएँ।

**आप क्या संभाल रहे हैं:** ${clean(message)}

## एक शांत, व्यावहारिक योजना
- [ ] इस हफ्ते का एक सबसे ज़रूरी नतीजा लिखें।
- [ ] तीन सबसे महत्वपूर्ण काम कैलेंडर पर रखें — लंबी सूची नहीं।
- [ ] रात में अगले दिन की तैयारी करें: कपड़े, खाना, बैग और पहला काम।
- [ ] 30 मिनट का एक खाली बफ़र छोड़ें।
- [ ] दिन के अंत में लिखें: क्या काम आया और क्या आसान हो सकता है।

### एक सरल दिनचर्या
1. **सुबह:** पानी, रोशनी और एक छोटी प्राथमिकता।
2. **दोपहर:** असली विराम — खाना, छोटी सैर या पाँच धीमी साँसें।
3. **शाम:** एक सतह साफ़ करें, कल की पहली चीज़ रखें, और रुक जाएँ।

> आपको परफेक्ट सिस्टम नहीं चाहिए। ऐसा चाहिए जो बुरे दिन भी दोहराया जा सके।

अपने काम के घंटे, परिवार की ज़िम्मेदारियाँ और सबसे कठिन हिस्सा बताएँ, तो मैं इसे आपके असली हफ्ते के हिसाब से बना सकता हूँ।${
      deep
        ? "\n\n### अगर हफ्ता पहले से भरा है\n- एक और तरीका जोड़ने के बजाय एक काम हटाएँ।\n- रखरखाव के काम एक 45 मिनट के ब्लॉक में रखें।\n- पहले नींद बचाएँ; बुनियादी चीज़ें स्थिर हों तो दिनचर्या बेहतर चलती है।"
        : ""
    }`;
  }

  return `Let's make this lighter and more doable.

**What you're handling:** ${clean(message)}

## A calm, practical plan
- [ ] Write down the one outcome that matters this week.
- [ ] Put the three most important tasks on your calendar — not a giant list.
- [ ] Prepare the night before: clothes, food, bag, and the first task.
- [ ] Leave one 30-minute buffer with nothing planned.
- [ ] At the end of the day, write one thing that worked and one thing to simplify.

### A simple routine
1. **Morning:** water, light, and one small priority.
2. **Midday:** a real pause — food, a short walk, or five slow breaths.
3. **Evening:** tidy one surface, set out tomorrow's first item, and stop.

> You do not need a perfect system. You need one you can repeat on a bad day.

Tell me your work hours, family commitments, and the part that feels hardest, and I will shape this around your actual week.${
    deep
      ? "\n\n### If the week is already full\n- Cut one commitment instead of squeezing in another technique.\n- Put maintenance tasks in a single 45-minute block.\n- Protect sleep first; routines work better when the basics are stable."
      : ""
  }`;
}

function moveAnswer(message: string, deep: boolean, hindi: boolean) {
  if (hindi) {
    return `आइए इसे धीरे और सुरक्षित तरीके से करें।

**आपकी ज़रूरत:** ${clean(message)}

## 5 मिनट का शांत ब्रेक
1. **20 सेकंड:** आराम से बैठें, कंधे नीचे छोड़ें।
2. **40 सेकंड:** गर्दन को धीरे-धीरे बाएँ और दाएँ घुमाएँ।
3. **60 सेकंड:** बॉक्स ब्रीदिंग — 4 गिनती में सांस लें, 4 रोकें, 4 छोड़ें, 4 रोकें।
4. **60 सेकंड:** कुर्सी पर बैठकर धीरे-धीरे कंधे और कलाई घुमाएँ।
5. **60 सेकंड:** खड़े होकर धीरे-धीरे चलें और सांस सामान्य करें।

> दर्द, चक्कर या सांस फूलने पर रुक जाएँ। यह चिकित्सीय सलाह नहीं है; स्वास्थ्य स्थिति हो तो पेशेवर से सलाह लें।${
      deep
        ? "\n\n### आगे क्या करें\n- अगर आपको गर्दन में अकड़न है, तो हर 45 मिनट में 2 मिनट का ब्रेक लें।\n- व्यायाम से पहले 2 मिनट वार्म-अप करें।\n- दर्द बढ़ने पर तुरंत रुकें और डॉक्टर से मिलें।"
        : ""
    }`;
  }

  const lower = message.toLowerCase();
  const isBreathing = /breath|calm|relax|stress|anxiet|sleep|wind/.test(lower);
  if (isBreathing) {
    return `Let's slow things down for five minutes.

**You asked for:** ${clean(message)}

## 5-minute calm break
1. **Arrive (30s):** sit comfortably, unclench your jaw, and let your hands rest.
2. **Notice (30s):** name one thing you can hear and one thing you can feel.
3. **Box breathing (2 min):** inhale for 4, hold for 4, exhale for 4, hold for 4. Shorten the count if it feels strained.
4. **Body scan (60s):** move your attention from your forehead to your feet and soften what you find.
5. **Return (30s):** wiggle your fingers and toes, then open your eyes.

> Stop if you feel dizzy or short of breath. This is general relaxation guidance, not medical advice.

### Make it a habit
- Anchor it to something you already do — after lunch or before your evening scroll.
- Keep the first version at three minutes so it is easy to repeat.${
      deep
        ? "\n\n### If your mind keeps racing\n- Count the exhale instead of trying to empty your mind.\n- Try a longer exhale: in for 4, out for 6.\n- Put both feet on the floor and notice the contact points."
        : ""
    }`;
  }

  return `Here's a gentle session you can do at home.

**You asked for:** ${clean(message)}

## 10-minute beginner reset
| Move | Time | Cue |
|---|---|---|
| March in place | 60s | Start easy and let your arms swing. |
| Squats | 45s | Sit back, knees track over toes. |
| Knee push-ups | 40s | Body in one line, lower with control. |
| Glute bridge | 45s | Press through heels, do not arch your back. |
| Bird dog | 40s | Reach opposite arm and leg, keep your back steady. |
| Dead bug | 40s | Keep your lower back gently pressed down. |
| Child's pose | 60s | Breathe into your back. |
| Slow breathing | 60s | Inhale through your nose, exhale longer. |

### Before you start
- Use a clear space and non-slip surface.
- Warm up for two minutes; stop if anything hurts.
- Choose the easier variation whenever you are unsure.

> Not medical advice. Stop if you feel pain, dizziness, or shortness of breath. Check with a professional if you have health conditions or are pregnant.

Want a 5-minute version, a desk-only version, or a routine for a specific area?${
    deep
      ? "\n\n### How to progress\n- Week 1: complete the session twice.\n- Week 2: add one slow repetition to each strength move.\n- Week 3: add a five-minute walk afterward.\n- Keep at least one recovery day between strength sessions."
      : ""
  }`;
}

export function buildMockResponse(options: {
  mode: ModeId;
  message: string;
  deep: boolean;
}) {
  const { mode, message, deep } = options;
  const hindi = isHindi(message);

  switch (mode) {
    case "code":
      return codeAnswer(message, deep, hindi);
    case "cook":
      return cookAnswer(message, deep, hindi);
    case "earn":
      return earnAnswer(message, deep, hindi);
    case "life":
      return lifeAnswer(message, deep, hindi);
    case "move":
      return moveAnswer(message, deep, hindi);
    default:
      return generalAnswer(message, deep, hindi);
  }
}
