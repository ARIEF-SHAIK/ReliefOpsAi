import { z } from 'zod';
import { config, isAiConfigured } from '../config.mjs';

const ExtractedReportSchema = z.object({
  emergencyType: z.string().min(1),
  areaLocation: z.string().min(1),
  affectedPopulation: z.number().int().nonnegative().nullable(),
  foodSupplies: z.string().min(1),
  waterRequirements: z.string().min(1),
  medicalRequirements: z.string().min(1),
  clothingOtherSupplies: z.string().min(1),
  urgentMedicalConcerns: z.string().min(1),
  additionalInfo: z.string(),
  severity: z.enum(['critical', 'high', 'moderate', 'unknown']),
  englishTranslation: z.string(),
  missingFields: z.array(z.string()),
  followUpQuestions: z.array(
    z.object({
      field: z.string(),
      question: z.string(),
    })
  ),
});

const FOLLOW_UP_PROMPTS = {
  en: {
    emergencyType: 'What type of emergency is happening right now (for example: flood, fire, building collapse, medical crisis)?',
    areaLocation: 'Which exact area, village, ward, or landmark is affected?',
    affectedPopulation: 'Approximately how many people are affected or stranded?',
    urgentMedicalConcerns: 'Is anyone injured, trapped, or in urgent medical danger?',
    waterRequirements: 'Do people there need clean drinking water, and roughly for how many?',
    foodSupplies: 'What food supplies are urgently needed?',
    medicalRequirements: 'What medicines, first-aid, or medical support are needed?',
    clothingOtherSupplies: 'Are blankets, dry clothing, or shelter tarpaulins needed?',
  },
  hi: {
    emergencyType: 'अभी किस प्रकार की आपात स्थिति है (जैसे बाढ़, आग, मकान गिरना, या स्वास्थ्य संकट)?',
    areaLocation: 'कौन-सा इलाका, गाँव, वार्ड या नजदीकी मुख्य स्थान प्रभावित है?',
    affectedPopulation: 'लगभग कितने लोग प्रभावित या फंसे हुए हैं?',
    urgentMedicalConcerns: 'क्या कोई घायल है, फंसा हुआ है, या किसी को तुरंत इलाज की जरूरत है?',
    waterRequirements: 'क्या वहां पीने के साफ पानी की आवश्यकता है, और लगभग कितने लोगों के लिए?',
    foodSupplies: 'किन खाद्य सामग्री या राशन की तुरंत आवश्यकता है?',
    medicalRequirements: 'कौन-सी दवाइयों, प्राथमिक उपचार या मेडिकल मदद की जरूरत है?',
    clothingOtherSupplies: 'क्या कंबल, सूखे कपड़े, तिरपाल या आश्रय की जरूरत है?',
  },
  te: {
    emergencyType: 'ఇప్పుడు అక్కడ ఏ రకమైన అత్యవసర పరిస్థితి ఉంది (ఉదాహరణకు: వరద, అగ్నిప్రమాదం, భవనం కూలడం, లేదా వైద్య అత్యవసర స్థితి)?',
    areaLocation: 'ఏ ప్రాంతం, గ్రామం, వార్డు లేదా దగ్గరి ముఖ్యమైన ప్రదేశం ప్రభావితమైంది?',
    affectedPopulation: 'సుమారు ఎంతమంది ప్రజలు ప్రభావితమయ్యారు లేదా చిక్కుకుపోయారు?',
    urgentMedicalConcerns: 'ఎవరైనా గాయపడ్డారా, చిక్కుకున్నారా, లేదా తక్షణ వైద్య సహాయం అవసరమా?',
    waterRequirements: 'అక్కడ తాగునీరు అవసరమా, సుమారు ఎంతమందికి కావాలి?',
    foodSupplies: 'తక్షణమే ఏ ఆహార పదార్థాలు అవసరం?',
    medicalRequirements: 'ఏ మందులు, ప్రథమ చికిత్స లేదా వైద్య సహాయం కావాలి?',
    clothingOtherSupplies: 'దుప్పట్లు, పొడి బట్టలు లేదా ఆశ్రయ సామాగ్రి అవసరమా?',
  },
};

const ESSENTIAL_ORDER = [
  'areaLocation',
  'emergencyType',
  'affectedPopulation',
  'urgentMedicalConcerns',
  'waterRequirements',
  'foodSupplies',
  'medicalRequirements',
];

function isUnknown(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') {
    const norm = value.trim().toLowerCase();
    return norm === '' || norm === 'unknown' || norm === 'not mentioned' || norm === 'n/a';
  }
  return false;
}

function buildGeminiPrompt({ transcript, language, followUpAnswers, currentDraft }) {
  const langName = language === 'hi' ? 'Hindi' : language === 'te' ? 'Telugu' : 'English';
  return `You are an emergency triage extraction engine for ReliefOps AI.
Selected reporter language: ${langName} (${language}).

Original emergency transcript (preserve meaning faithfully):
"""
${transcript}
"""

${followUpAnswers?.length ? `Reporter follow-up answers:\n${followUpAnswers.map((qa) => `- [${qa.field}] Q: ${qa.question}\n  A: ${qa.answer}`).join('\n')}` : ''}

${currentDraft ? `Previously extracted draft (merge new facts, do not lose confirmed facts unless corrected):\n${JSON.stringify(currentDraft)}` : ''}

STRICT RULES:
1. Extract ONLY facts explicitly stated in the transcript or follow-up answers.
2. NEVER invent, guess, or assume missing facts or numbers.
3. If a string field is not stated, set its value to "unknown".
4. If affectedPopulation is not stated as a number or clear count, set affectedPopulation to null.
5. Preserve accuracy: set englishTranslation to a clear, accurate English translation of the combined transcript + follow-up answers (if already English, provide the clean English transcript).
6. For missingFields, list any of [areaLocation, emergencyType, affectedPopulation, urgentMedicalConcerns, waterRequirements, foodSupplies, medicalRequirements, clothingOtherSupplies] that remain "unknown" or null.
7. For followUpQuestions, generate up to 3 short, calm, clear questions WRITTEN IN ${langName.toUpperCase()} for the highest-priority missing essential fields (prioritize areaLocation, emergencyType, affectedPopulation, urgentMedicalConcerns, waterRequirements, foodSupplies, medicalRequirements). If all key fields are known, return [].
8. Set severity to "critical" if injuries/trapped/life-threatening medical issues or large stranded population are explicitly stated; "high" for severe urgent supply shortage or active disaster; "moderate" for non-life-threatening requests; "unknown" if insufficient info.

Return strictly valid JSON matching this schema:
{
  "emergencyType": string,
  "areaLocation": string,
  "affectedPopulation": integer | null,
  "foodSupplies": string,
  "waterRequirements": string,
  "medicalRequirements": string,
  "clothingOtherSupplies": string,
  "urgentMedicalConcerns": string,
  "additionalInfo": string,
  "severity": "critical" | "high" | "moderate" | "unknown",
  "englishTranslation": string,
  "missingFields": string[],
  "followUpQuestions": [{ "field": string, "question": string }]
}`;
}

async function callGeminiExtraction(params) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: buildGeminiPrompt(params) }],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(`Gemini API HTTP ${response.status}: ${errText.slice(0, 200)}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Gemini API returned an empty candidate response.');
    }

    const parsedJson = JSON.parse(rawText);
    return ExtractedReportSchema.parse(parsedJson);
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeDigits(text) {
  // Convert Devanagari (०-९) and Telugu (౦-౯) digits to ASCII 0-9
  return text
    .replace(/[\u0966-\u096F]/g, (ch) => String(ch.charCodeAt(0) - 0x0966))
    .replace(/[\u0C66-\u0C6F]/g, (ch) => String(ch.charCodeAt(0) - 0x0C66));
}

function detectPopulation(text) {
  const norm = normalizeDigits(text);
  const patterns = [
    /(\d{1,6})\s*(?:people|persons|residents|villagers|families|adults|children|kids|victims|log|logon|व्यक्ति|लोग|लोगों|परिवार|మంది|ప్రజలు|కుటుంబాలు)/i,
    /(?:around|about|approx(?:imately)?|nearly|almost|लगभग|करीब|సుమారు)\s*(\d{1,6})/i,
  ];
  for (const re of patterns) {
    const match = norm.match(re);
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (Number.isFinite(num) && num > 0) return num;
    }
  }
  const standalone = norm.match(/\b(\d{1,5})\b/);
  if (standalone && /(?:affected|stranded|trapped|injured|प्रभावित|फंसे|घायल|బాధితులు|చిక్కుకున్నారు)/i.test(norm)) {
    return Number.parseInt(standalone[1], 10);
  }
  return null;
}

function detectLocation(text) {
  const patterns = [
    /(?:in|at|near|around|from|village|area|ward|colony|nagar|district)\s+([A-Z][a-zA-Z0-9\s-]{2,40}?)(?=\s*(?:,|\.|and|where|with|need|needs|are|is|has|have|$))/i,
    /([\p{L}\p{M}0-9-]{2,30}(?:\s+[\p{L}\p{M}0-9-]{2,25}){0,2})\s+(?:में|इलाके\s+में|गाँव\s+में|क्षेत्र\s+में)/u,
    /([\p{L}\p{M}0-9-]{2,30}(?:\s+[\p{L}\p{M}0-9-]{2,25})?)\s+(?:ప్రాంతంలో|గ్రామంలో|వార్డులో|కాలనీలో|నగర్\s*లో|లో)/u,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) {
      const cleaned = m[1].trim();
      if (cleaned.length >= 2 && !/^(the|this|here|there|we|our|my|is|are)$/i.test(cleaned)) {
        return cleaned;
      }
    }
  }
  return null;
}

function deterministicFallbackExtract({ transcript, language, followUpAnswers = [], currentDraft = null }) {
  const combinedText = [transcript, ...followUpAnswers.map((qa) => qa.answer)].filter(Boolean).join('. ');
  const lower = combinedText.toLowerCase();

  const draft = {
    emergencyType: currentDraft?.emergencyType || 'unknown',
    areaLocation: currentDraft?.areaLocation || 'unknown',
    affectedPopulation: currentDraft?.affectedPopulation ?? null,
    foodSupplies: currentDraft?.foodSupplies || 'unknown',
    waterRequirements: currentDraft?.waterRequirements || 'unknown',
    medicalRequirements: currentDraft?.medicalRequirements || 'unknown',
    clothingOtherSupplies: currentDraft?.clothingOtherSupplies || 'unknown',
    urgentMedicalConcerns: currentDraft?.urgentMedicalConcerns || 'unknown',
    additionalInfo: currentDraft?.additionalInfo || '',
    severity: currentDraft?.severity || 'unknown',
  };

  // Merge direct follow-up answers into their targeted field cleanly
  for (const qa of followUpAnswers) {
    const ans = (qa.answer || '').trim();
    if (!ans) continue;
    if (qa.field === 'affectedPopulation') {
      const pop = detectPopulation(ans) ?? (Number.parseInt(normalizeDigits(ans), 10) || null);
      if (pop) draft.affectedPopulation = pop;
    } else if (qa.field === 'areaLocation' && isUnknown(draft.areaLocation)) {
      draft.areaLocation = ans;
    } else if (qa.field === 'emergencyType' && isUnknown(draft.emergencyType)) {
      draft.emergencyType = ans;
    } else if (qa.field in draft && isUnknown(draft[qa.field])) {
      draft[qa.field] = ans;
    }
  }

  // Emergency type detection (EN / HI / TE)
  if (isUnknown(draft.emergencyType)) {
    if (/(flood|waterlogging|submerged|river overflow|बाढ़|जलभराव|पानी भर|baadh|వరద|నీరు చేరింది|varada)/i.test(combinedText)) {
      draft.emergencyType = 'Flood';
    } else if (/(earthquake|tremor|quake|भूकंप|భూకంపం)/i.test(combinedText)) {
      draft.emergencyType = 'Earthquake';
    } else if (/(fire|burning|smoke|blaze|आग|अग्निकांड|అగ్నిప్రమాదం|మంటలు)/i.test(combinedText)) {
      draft.emergencyType = 'Fire';
    } else if (/(landslide|mudslide|भूस्खलन|కొండచరియలు)/i.test(combinedText)) {
      draft.emergencyType = 'Landslide';
    } else if (/(cyclone|storm|hurricane|तूफान|तुफान|తుఫాను)/i.test(combinedText)) {
      draft.emergencyType = 'Cyclone / Storm';
    } else if (/(collapse|accident|building fell|इमारत गिर|भवन गिर|భవనం కూలి)/i.test(combinedText)) {
      draft.emergencyType = 'Structural Collapse';
    } else if (/(medical|epidemic|outbreak|poisoning|स्वास्थ्य|बीमारी|వైద్య అత్యవసర)/i.test(combinedText)) {
      draft.emergencyType = 'Medical Emergency';
    }
  }

  if (isUnknown(draft.areaLocation)) {
    const loc = detectLocation(combinedText);
    if (loc) draft.areaLocation = loc;
  }

  if (draft.affectedPopulation === null) {
    draft.affectedPopulation = detectPopulation(combinedText);
  }

  if (isUnknown(draft.waterRequirements)) {
    if (/(drinking water|clean water|water bottle|water|पीने का पानी|साफ पानी|पानी|paani|తాగునీరు|మంచినీరు|నీళ్ళు|నీరు|neeru)/i.test(combinedText)) {
      draft.waterRequirements = 'Clean drinking water requested';
    }
  }

  if (isUnknown(draft.foodSupplies)) {
    if (/(food|ration|rice|milk|baby food|biscuit|meals|खाना|भोजन|राशन|दूध|khana|ఆహారం|భోజనం|రేషన్|బియ్యం|పాలు)/i.test(combinedText)) {
      draft.foodSupplies = 'Emergency food & ration supplies requested';
    }
  }

  if (isUnknown(draft.medicalRequirements)) {
    if (/(medicine|medical|first aid|doctor|ambulance|ors|bandage|tablet|दवाई|दवाइयां|दवा|डॉक्टर|एम्बुलेंस|प्राथमिक उपचार|మందులు|డాక్టర్|అంబులెన్స్|వైద్య|ప్రథమ చికిత్స)/i.test(combinedText)) {
      draft.medicalRequirements = 'Medicines / first-aid / medical team requested';
    }
  }

  if (isUnknown(draft.clothingOtherSupplies)) {
    if (/(blanket|clothes|clothing|tarpaulin|tent|shelter|torch|कंबल|कपड़े|तिरपाल|आश्रय|टेंट|దుప్పట్లు|బట్టలు|టార్పాలిన్|ఆశ్రయం)/i.test(combinedText)) {
      draft.clothingOtherSupplies = 'Blankets, clothing, or temporary shelter requested';
    }
  }

  if (isUnknown(draft.urgentMedicalConcerns)) {
    if (/(injur|bleeding|trapped|critical|unconscious|pregnant|elderly|sick|fever|घायल|चोट|फंसे|गंभीर|बेहोश|गर्भवती|బుగ్గ|గాయ|చిక్కు|అపస్మారక|గర్భిణీ|తీవ్ర|రక్తస్రావం)/i.test(combinedText)) {
      draft.urgentMedicalConcerns = 'Injuries, trapped persons, or urgent medical risk reported';
    }
  }

  // Severity derived strictly from explicitly stated indicators
  if (
    !isUnknown(draft.urgentMedicalConcerns) ||
    /(trapped|critical|urgent|immediately|stranded|फंसे|तुरंत|गंभीर|చిక్కు|తక్షణం|తీవ్ర)/i.test(lower) ||
    (draft.affectedPopulation !== null && draft.affectedPopulation >= 100)
  ) {
    draft.severity = 'critical';
  } else if (!isUnknown(draft.emergencyType) && (!isUnknown(draft.waterRequirements) || !isUnknown(draft.foodSupplies))) {
    draft.severity = 'high';
  } else if (!isUnknown(draft.emergencyType)) {
    draft.severity = 'moderate';
  } else {
    draft.severity = 'unknown';
  }

  if (!draft.additionalInfo) {
    draft.additionalInfo = language === 'en' ? '' : `Original ${language.toUpperCase()} report preserved verbatim.`;
  }

  const missingFields = ESSENTIAL_ORDER.filter((field) =>
    field === 'affectedPopulation' ? draft.affectedPopulation === null : isUnknown(draft[field])
  );
  if (isUnknown(draft.clothingOtherSupplies)) {
    missingFields.push('clothingOtherSupplies');
  }

  const prompts = FOLLOW_UP_PROMPTS[language] || FOLLOW_UP_PROMPTS.en;
  const followUpQuestions = missingFields.slice(0, 3).map((field) => ({
    field,
    question: prompts[field] || FOLLOW_UP_PROMPTS.en[field],
  }));

  let englishTranslation = combinedText;
  if (language !== 'en') {
    const summaryParts = [
      `[${language.toUpperCase()} Fallback Summary — Live Gemini API not active for full translation]`,
      `Type: ${draft.emergencyType}`,
      `Area: ${draft.areaLocation}`,
      `Affected: ${draft.affectedPopulation ?? 'unknown'}`,
      `Water: ${draft.waterRequirements}`,
      `Food: ${draft.foodSupplies}`,
      `Medical: ${draft.medicalRequirements}`,
      `Urgent: ${draft.urgentMedicalConcerns}`,
    ];
    englishTranslation = summaryParts.join(' | ');
  }

  return {
    ...draft,
    englishTranslation,
    missingFields,
    followUpQuestions,
  };
}

export async function extractEmergencyDetails({ transcript, language, followUpAnswers = [], currentDraft = null }) {
  if (isAiConfigured()) {
    try {
      const extracted = await callGeminiExtraction({ transcript, language, followUpAnswers, currentDraft });
      return {
        extracted,
        extractionMode: 'live_gemini',
        modelName: config.geminiModel,
        fallbackReason: null,
      };
    } catch (error) {
      const fallback = deterministicFallbackExtract({ transcript, language, followUpAnswers, currentDraft });
      return {
        extracted: fallback,
        extractionMode: 'fallback_parser',
        modelName: 'deterministic-multilingual-parser',
        fallbackReason: error instanceof Error ? error.message : 'Gemini extraction unavailable',
      };
    }
  }

  const fallback = deterministicFallbackExtract({ transcript, language, followUpAnswers, currentDraft });
  return {
    extracted: fallback,
    extractionMode: 'fallback_parser',
    modelName: 'deterministic-multilingual-parser',
    fallbackReason: 'GEMINI_API_KEY is not configured in server .env',
  };
}
