import type { SupportedLanguage } from '../types/emergency';

export interface LanguagePack {
  languageName: string;
  speechLocale: string;
  navPublicReport: string;
  navAdminPortal: string;
  badgeNoLogin: string;
  heroTitle: string;
  heroSubtitle: string;
  stepSpeak: string;
  stepClarify: string;
  stepConfirm: string;
  stepDone: string;
  tapToSpeak: string;
  listeningNow: string;
  tapToStop: string;
  understandingState: string;
  speakHint: string;
  micUnavailableNotice: string;
  micPermissionDenied: string;
  toggleManualOn: string;
  toggleVoiceOn: string;
  transcriptLabel: string;
  transcriptPlaceholder: string;
  clearTranscript: string;
  analyzeButton: string;
  analyzingButton: string;
  demoSamplesLabel: string;
  demoSampleBadge: string;
  demoSampleText: string;
  voiceGuidanceOn: string;
  voiceGuidanceOff: string;
  readAloud: string;
  stopReading: string;
  followUpTitle: string;
  followUpSubtitle: string;
  typeAnswerPlaceholder: string;
  speakAnswer: string;
  stopAnswerMic: string;
  updateWithAnswers: string;
  skipToReview: string;
  reviewTitle: string;
  reviewSubtitle: string;
  originalTranscriptTitle: string;
  englishSummaryTitle: string;
  unknownLabel: string;
  editHint: string;
  backToSpeak: string;
  submitButton: string;
  submittingButton: string;
  submittedTitle: string;
  submittedSubtitle: string;
  referenceLabel: string;
  coordinationQueuedLabel: string;
  coordinationQueuedDesc: string;
  newReportButton: string;
  liveGeminiBadge: string;
  fallbackBadge: string;
  fields: {
    emergencyType: string;
    areaLocation: string;
    affectedPopulation: string;
    foodSupplies: string;
    waterRequirements: string;
    medicalRequirements: string;
    clothingOtherSupplies: string;
    urgentMedicalConcerns: string;
    additionalInfo: string;
    severity: string;
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, LanguagePack> = {
  en: {
    languageName: 'English',
    speechLocale: 'en-IN',
    navPublicReport: 'Public Emergency Report',
    navAdminPortal: 'Gov Admin Portal',
    badgeNoLogin: 'Open Access — No Login Required',
    heroTitle: 'Report an Emergency by Voice',
    heroSubtitle:
      'Speak naturally in English, Hindi, or Telugu. Tell us what happened, where you are, and what supplies or medical help are needed.',
    stepSpeak: '1. Speak or Type',
    stepClarify: '2. Follow-Up',
    stepConfirm: '3. Confirm Details',
    stepDone: '4. Dispatched to Ops',
    tapToSpeak: 'Tap Microphone to Speak',
    listeningNow: 'Listening… Speak clearly',
    tapToStop: 'Tap to Stop Recording',
    understandingState: 'Understanding your emergency report…',
    speakHint: 'Example: "Flood water entered Ramnagar colony near the river bridge. Around 120 people need drinking water and medicine."',
    micUnavailableNotice:
      'Voice recognition is not supported in this browser. Manual text entry is active below so you can type your report.',
    micPermissionDenied:
      'Microphone access was blocked or unavailable. You can allow microphone access in your browser or type your report below.',
    toggleManualOn: 'Prefer typing? Switch to text entry',
    toggleVoiceOn: 'Use microphone instead',
    transcriptLabel: 'Live Emergency Transcript (Original Language Preserved)',
    transcriptPlaceholder: 'Your spoken words appear here automatically, or you can type your emergency details directly…',
    clearTranscript: 'Clear',
    analyzeButton: 'Understand & Extract Report',
    analyzingButton: 'Analyzing Emergency…',
    demoSamplesLabel: 'Test without microphone:',
    demoSampleBadge: 'Demo Sample',
    demoSampleText:
      'Heavy flood water has entered Ramnagar Colony near Krishna River bridge. Around 140 residents are stranded on rooftops. We urgently need clean drinking water and first-aid medicines for two injured elders.',
    voiceGuidanceOn: 'Voice Read-Aloud: ON',
    voiceGuidanceOff: 'Voice Read-Aloud: OFF',
    readAloud: 'Read Aloud',
    stopReading: 'Stop Audio',
    followUpTitle: 'A Few Quick Follow-Up Questions',
    followUpSubtitle:
      'Some essential details were not mentioned. Answer what you know (speak or type), or continue to review if unknown.',
    typeAnswerPlaceholder: 'Type your answer or tap the mic…',
    speakAnswer: 'Speak Answer',
    stopAnswerMic: 'Stop Mic',
    updateWithAnswers: 'Update Report Details',
    skipToReview: 'Skip & Review Report',
    reviewTitle: 'Review & Confirm Emergency Report',
    reviewSubtitle:
      'Verify the extracted details below. Unmentioned fields remain marked as unknown — never invented. You may edit any field before submitting.',
    originalTranscriptTitle: 'Preserved Original Report',
    englishSummaryTitle: 'English Translation / Command Summary',
    unknownLabel: 'Unknown',
    editHint: 'Edit any field directly if needed.',
    backToSpeak: 'Back / Add More Details',
    submitButton: 'Confirm & Submit Emergency Report',
    submittingButton: 'Submitting to ReliefOps…',
    submittedTitle: 'Emergency Report Received',
    submittedSubtitle:
      'Your report is saved and queued for the ReliefOps Multi-Agent Coordination team. Government administrators review and approve vehicle dispatch.',
    referenceLabel: 'Report Reference Code',
    coordinationQueuedLabel: 'Coordination Status',
    coordinationQueuedDesc: 'Initial AI relief analysis queued — Pending Government Admin Approval.',
    newReportButton: 'Submit Another Emergency Report',
    liveGeminiBadge: 'Extracted via Live Gemini AI',
    fallbackBadge: 'Deterministic Parser Fallback (No Gemini Key)',
    fields: {
      emergencyType: 'Emergency Type',
      areaLocation: 'Area / Location',
      affectedPopulation: 'Affected Population',
      foodSupplies: 'Required Food Supplies',
      waterRequirements: 'Drinking Water Requirements',
      medicalRequirements: 'Medical Requirements',
      clothingOtherSupplies: 'Clothing & Other Supplies',
      urgentMedicalConcerns: 'Injuries / Urgent Medical Concerns',
      additionalInfo: 'Additional Information',
      severity: 'Estimated Severity',
    },
  },
  hi: {
    languageName: 'हिन्दी (Hindi)',
    speechLocale: 'hi-IN',
    navPublicReport: 'आपातकालीन रिपोर्ट',
    navAdminPortal: 'प्रशासन पोर्टल',
    badgeNoLogin: 'सार्वजनिक सेवा — लॉगिन की आवश्यकता नहीं',
    heroTitle: 'आवाज़ से आपात स्थिति की रिपोर्ट करें',
    heroSubtitle:
      'अपनी भाषा में स्वाभाविक रूप से बोलें। बताएं कि क्या हुआ है, कौन-सा इलाका प्रभावित है, और किस मदद या सामग्री की जरूरत है।',
    stepSpeak: '1. बोलें या लिखें',
    stepClarify: '2. अतिरिक्त जानकारी',
    stepConfirm: '3. पुष्टि करें',
    stepDone: '4. दर्ज हो गया',
    tapToSpeak: 'बोलने के लिए माइक दबाएं',
    listeningNow: 'सुन रहे हैं… स्पष्ट बोलें',
    tapToStop: 'रिकॉर्डिंग रोकने के लिए दबाएं',
    understandingState: 'आपकी आपातकालीन जानकारी समझी जा रही है…',
    speakHint: 'उदाहरण: "गांधी नगर वार्ड 4 में बाढ़ का पानी भर गया है। लगभग 80 लोगों को पीने के पानी और दवाइयों की जरूरत है।"',
    micUnavailableNotice:
      'इस ब्राउज़र में वॉइस रिकॉर्डिंग उपलब्ध नहीं है। आप नीचे सीधे लिखकर अपनी रिपोर्ट दर्ज कर सकते हैं।',
    micPermissionDenied:
      'माइक्रोफोन की अनुमति नहीं मिली। कृपया अनुमति दें या नीचे बॉक्स में अपनी समस्या लिखें।',
    toggleManualOn: 'लिखकर बताना चाहते हैं? कीबोर्ड खोलें',
    toggleVoiceOn: 'माइक्रोफोन का उपयोग करें',
    transcriptLabel: 'लाइव ट्रांसक्रिप्ट (मूल भाषा सुरक्षित रखी जाएगी)',
    transcriptPlaceholder: 'आपकी आवाज़ यहाँ दिखेगी, या आप सीधे हिंदी में लिख सकते हैं…',
    clearTranscript: 'साफ़ करें',
    analyzeButton: 'जानकारी समझें और फॉर्म भरें',
    analyzingButton: 'विश्लेषण हो रहा है…',
    demoSamplesLabel: 'माइक के बिना जांचें:',
    demoSampleBadge: 'डेमो उदाहरण',
    demoSampleText:
      'रामनगर कॉलोनी में नदी के पास भारी बाढ़ का पानी घुस गया है। लगभग 120 लोग फंसे हुए हैं। हमें तुरंत पीने का साफ पानी, खाना और दो घायल बुजुर्गों के लिए दवाइयां चाहिए।',
    voiceGuidanceOn: 'आवाज़ मार्गदर्शन: चालू',
    voiceGuidanceOff: 'आवाज़ मार्गदर्शन: बंद',
    readAloud: 'सुनें',
    stopReading: 'रोकें',
    followUpTitle: 'कुछ ज़रूरी सवाल',
    followUpSubtitle:
      'कुछ जरूरी जानकारी स्पष्ट नहीं हो पाई। जितना पता हो बोलकर या लिखकर बताएं, या आगे बढ़ें।',
    typeAnswerPlaceholder: 'अपना उत्तर लिखें या माइक दबाएं…',
    speakAnswer: 'बोलकर उत्तर दें',
    stopAnswerMic: 'माइक रोकें',
    updateWithAnswers: 'उत्तर जोड़कर रिपोर्ट अपडेट करें',
    skipToReview: 'आगे समीक्षा करें',
    reviewTitle: 'रिपोर्ट की समीक्षा और पुष्टि करें',
    reviewSubtitle:
      'नीचे निकाली गई जानकारी जांचें। जो बात नहीं बताई गई वह "अज्ञात" रहेगी — कोई अनुमान नहीं जोड़ा गया है।',
    originalTranscriptTitle: 'मूल भाषा की रिपोर्ट (सुरक्षित)',
    englishSummaryTitle: 'अंग्रेजी अनुवाद / नियंत्रण कक्ष सारांश',
    unknownLabel: 'अज्ञात (Unknown)',
    editHint: 'आवश्यकता हो तो किसी भी जानकारी को सुधारें।',
    backToSpeak: 'वापस जाएं / और जोड़ें',
    submitButton: 'पुष्टि करें और रिपोर्ट भेजें',
    submittingButton: 'रिपोर्ट भेजी जा रही है…',
    submittedTitle: 'आपातकालीन रिपोर्ट दर्ज हो गई',
    submittedSubtitle:
      'आपकी रिपोर्ट सुरक्षित कर ली गई है और राहत समन्वय टीम को भेज दी गई है। अधिकारी वाहन भेजने की स्वीकृति देंगे।',
    referenceLabel: 'रिपोर्ट संदर्भ संख्या',
    coordinationQueuedLabel: 'समन्वय स्थिति',
    coordinationQueuedDesc: 'प्रारंभिक AI राहत योजना तैयार — सरकारी अधिकारी की स्वीकृति प्रतीक्षित है।',
    newReportButton: 'नई आपातकालीन रिपोर्ट दर्ज करें',
    liveGeminiBadge: 'Live Gemini AI द्वारा निकाला गया',
    fallbackBadge: 'फ़ॉलबैक पार्सर (Gemini API कुंजी उपलब्ध नहीं)',
    fields: {
      emergencyType: 'आपात स्थिति का प्रकार',
      areaLocation: 'प्रभावित क्षेत्र / स्थान',
      affectedPopulation: 'प्रभावित लोगों की संख्या',
      foodSupplies: 'आवश्यक खाद्य सामग्री',
      waterRequirements: 'पीने के पानी की आवश्यकता',
      medicalRequirements: 'चिकित्सा / दवाइयों की जरूरत',
      clothingOtherSupplies: 'कपड़े, कंबल व अन्य सामग्री',
      urgentMedicalConcerns: 'चोट / गंभीर स्वास्थ्य चिंता',
      additionalInfo: 'अतिरिक्त जानकारी',
      severity: 'गंभीरता स्तर',
    },
  },
  te: {
    languageName: 'తెలుగు (Telugu)',
    speechLocale: 'te-IN',
    navPublicReport: 'అత్యవసర నివేదిక',
    navAdminPortal: 'ప్రభుత్వ అడ్మిన్ పోర్టల్',
    badgeNoLogin: 'అందరికీ అందుబాటులో — లాగిన్ అవసరం లేదు',
    heroTitle: 'మాటల ద్వారా అత్యవసర పరిస్థితిని తెలియజేయండి',
    heroSubtitle:
      'తెలుగు, హిందీ లేదా ఇంగ్లీషులో సహజంగా మాట్లాడండి. ఎక్కడ ఏమి జరిగిందో, ఎంతమంది ఉన్నారో, ఏ సహాయం కావాలో చెప్పండి.',
    stepSpeak: '1. మాట్లాడండి / రాయండి',
    stepClarify: '2. అదనపు వివరాలు',
    stepConfirm: '3. నిర్ధారించండి',
    stepDone: '4. నమోదైంది',
    tapToSpeak: 'మాట్లాడటానికి మైక్ నొక్కండి',
    listeningNow: 'వింటున్నాము… స్పష్టంగా మాట్లాడండి',
    tapToStop: 'రికార్డింగ్ ఆపడానికి నొక్కండి',
    understandingState: 'మీ అత్యవసర సమాచారాన్ని అర్థం చేసుకుంటున్నాము…',
    speakHint: 'ఉదాహరణ: "విజయవాడ లంక ప్రాంతంలో వరద నీరు ఇళ్లలోకి వచ్చింది. దాదాపు 90 మందికి తాగునీరు, మందులు అవసరం."',
    micUnavailableNotice:
      'ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు అందుబాటులో లేదు. మీరు క్రింద టైప్ చేసి నివేదిక పంపవచ్చు.',
    micPermissionDenied:
      'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి అనుమతి ఇవ్వండి లేదా క్రింద టైప్ చేయండి.',
    toggleManualOn: 'టైప్ చేయాలనుకుంటున్నారా? కీబోర్డ్ వాడండి',
    toggleVoiceOn: 'మైక్రోఫోన్ వాడండి',
    transcriptLabel: 'ప్రత్యక్ష లిప్యంతరీకరణ (మీ అసలు భాష భద్రపరచబడుతుంది)',
    transcriptPlaceholder: 'మీరు మాట్లాడినది ఇక్కడ కనిపిస్తుంది, లేదా నేరుగా తెలుగులో టైప్ చేయండి…',
    clearTranscript: 'తొలగించు',
    analyzeButton: 'సమాచారం విశ్లేషించండి',
    analyzingButton: 'విశ్లేషిస్తున్నాము…',
    demoSamplesLabel: 'మైక్ లేకుండా పరీక్షించండి:',
    demoSampleBadge: 'డెమో నమూనా',
    demoSampleText:
      'కృష్ణా నది సమీపంలోని రాంనగర్ కాలనీలో వరద నీరు ఇళ్లలోకి చేరింది. సుమారు 110 మంది చిక్కుకున్నారు. మాకు తక్షణమే తాగునీరు, ఆహారం మరియు గాయపడిన ఇద్దరు వృద్ధులకు మందులు కావాలి.',
    voiceGuidanceOn: 'వాయిస్ మార్గదర్శకం: ఆన్',
    voiceGuidanceOff: 'వాయిస్ మార్గదర్శకం: ఆఫ్',
    readAloud: 'వినండి',
    stopReading: 'ఆపు',
    followUpTitle: 'కొన్ని ముఖ్యమైన ప్రశ్నలు',
    followUpSubtitle:
      'కొన్ని కీలక వివరాలు స్పష్టంగా లేవు. మీకు తెలిసినవి మాట్లాడి లేదా టైప్ చేసి చెప్పండి, తెలియకపోతే ముందుకు వెళ్లండి.',
    typeAnswerPlaceholder: 'మీ సమాధానం రాయండి లేదా మైక్ నొక్కండి…',
    speakAnswer: 'మాట్లాడి చెప్పండి',
    stopAnswerMic: 'మైక్ ఆపండి',
    updateWithAnswers: 'సమాధానాలతో నివేదికను అప్డేట్ చేయండి',
    skipToReview: 'నివేదిక సమీక్షకు వెళ్లండి',
    reviewTitle: 'అత్యవసర నివేదికను నిర్ధారించండి',
    reviewSubtitle:
      'క్రింది వివరాలను సరిచూడండి. మీరు చెప్పని వివరాలు "తెలియదు"గా ఉంచబడ్డాయి — ఏ సమాచారమూ ఊహించబడలేదు.',
    originalTranscriptTitle: 'అసలు భాష నివేదిక (భద్రపరచబడింది)',
    englishSummaryTitle: 'ఇంగ్లీష్ అనువాదం / కమాండ్ సెంటర్ సారాంశం',
    unknownLabel: 'తెలియదు (Unknown)',
    editHint: 'అవసరమైతే ఏ ఫీల్డ్‌నైనా సవరించవచ్చు.',
    backToSpeak: 'వెనక్కి / మరిన్ని వివరాలు జోడించండి',
    submitButton: 'నిర్ధారించి నివేదిక పంపండి',
    submittingButton: 'నివేదిక పంపబడుతోంది…',
    submittedTitle: 'అత్యవసర నివేదిక నమోదైంది',
    submittedSubtitle:
      'మీ నివేదిక సేవ్ చేయబడింది మరియు రిలీఫ్ కోఆర్డినేషన్ బృందానికి పంపబడింది. అధికారులు వాహన పంపిణీని ఆమోదిస్తారు.',
    referenceLabel: 'నివేదిక రిఫరెన్స్ కోడ్',
    coordinationQueuedLabel: 'సమన్వయ స్థితి',
    coordinationQueuedDesc: 'ప్రాథమిక AI సహాయ ప్రణాళిక సిద్ధమైంది — ప్రభుత్వ అడ్మిన్ ఆమోదం కోసం వేచి ఉంది.',
    newReportButton: 'మరో అత్యవసర నివేదిక పంపండి',
    liveGeminiBadge: 'Live Gemini AI ద్వారా సేకరించబడింది',
    fallbackBadge: 'ఫాల్‌బ్యాక్ పార్సర్ (Gemini API కీ లేదు)',
    fields: {
      emergencyType: 'అత్యవసర రకం',
      areaLocation: 'ప్రాంతం / ప్రదేశం',
      affectedPopulation: 'ప్రభావిత జనాభా',
      foodSupplies: 'అవసరమైన ఆహారం',
      waterRequirements: 'తాగునీటి అవసరం',
      medicalRequirements: 'వైద్య / మందుల అవసరం',
      clothingOtherSupplies: 'దుస్తులు, దుప్పట్లు & ఇతర సామాగ్రి',
      urgentMedicalConcerns: 'గాయాలు / అత్యవసర వైద్య సమస్యలు',
      additionalInfo: 'అదనపు సమాచారం',
      severity: 'తీవ్రత స్థాయి',
    },
  },
};
