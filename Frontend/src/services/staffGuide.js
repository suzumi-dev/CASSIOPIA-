/*
 * Staff guideline assistant: frontend-only sample knowledge.
 * Clearly labelled sample responses. Replace with a real knowledge-base
 * integration later; never expose provider keys in the browser.
 */

const RESPONSES = {
  en: {
    confidentiality: {
      title: 'Explaining confidentiality',
      sections: [
        {
          heading: 'Start with control',
          body: 'Say plainly: “You decide what you share and who can see it.” Explain that services only receive the information she consents to share.',
        },
        {
          heading: 'Be specific about limits',
          body: 'If there is an immediate risk to life, staff may need to act to keep someone safe. Explain this before collecting details, not after.',
        },
        {
          heading: 'Words to avoid',
          body: 'Avoid “I promise nobody will ever know.” Use “I will explain who can see each part, and you can ask me to stop.”',
        },
      ],
    },
    danger: {
      title: 'Immediate danger',
      sections: [
        {
          heading: 'Safety first',
          body: 'If she may be in immediate danger, help her move to a safer place and contact local emergency services where that is safe and available.',
        },
        {
          heading: 'Do not delay for paperwork',
          body: 'Do not ask her to complete forms or retell the full story before addressing immediate medical or physical safety needs.',
        },
        {
          heading: 'In this demo',
          body: 'The in-app Emergency page is a simulation. It does not contact police or responders. Real escalation needs verified partnerships and a staffed process.',
        },
      ],
    },
    referral: {
      title: 'Making a referral',
      sections: [
        {
          heading: 'Consent before contact',
          body: 'Confirm which service may be contacted, what information may be shared, and how she wants to be reached. Record the choice.',
        },
        {
          heading: 'One case ID',
          body: 'Use the existing case ID so she does not have to retell her story. Do not create duplicate cases for the same request.',
        },
        {
          heading: 'Close the loop',
          body: 'Tell her what happens next and when to expect an update. If a service is full, offer an alternative rather than leaving the referral open.',
        },
      ],
    },
    language: {
      title: 'Language and communication',
      sections: [
        {
          heading: 'Use her language',
          body: 'Offer Amharic, English, or another language she prefers. Use short sentences and check understanding without sounding hurried.',
        },
        {
          heading: 'Interpreters',
          body: 'Use a trained interpreter when possible. Avoid using a family member or someone from her community without her clear consent.',
        },
        {
          heading: 'Translation limits',
          body: 'The translations in this prototype are drafts and need native-speaker review before real use.',
        },
      ],
    },
    documentation: {
      title: 'Documenting without retraumatizing',
      sections: [
        {
          heading: 'Ask only what is needed',
          body: 'Collect the minimum information needed for the service. Explain why each question is asked and allow her to skip what she does not want to answer.',
        },
        {
          heading: 'Her words, not a test',
          body: 'Do not challenge inconsistencies or ask her to prove the story. Record what she chooses to share, clearly and without judgement.',
        },
        {
          heading: 'Pause and check in',
          body: 'Offer breaks. Watch for distress. It is appropriate to stop and continue later if she prefers.',
        },
      ],
    },
    general: {
      title: 'Survivor-centred practice',
      sections: [
        {
          heading: 'Believe and do not blame',
          body: 'Respond with calm respect. Avoid “why” questions that can sound like blame. Focus on what she wants to happen next.',
        },
        {
          heading: 'Explain each step',
          body: 'Say who will see the information, what will happen, and how long it may take. Ask before sharing anything with another service.',
        },
        {
          heading: 'Verify this sample',
          body: 'This is a frontend sample response, not legal, medical, or safeguarding advice. Follow your organisation’s approved protocol.',
        },
      ],
    },
  },
  am: {
    confidentiality: {
      title: 'ሚስጥራዊነትን ማብራራት',
      sections: [
        {
          heading: 'ከቁጥጥር ይጀምሩ',
          body: '“ምን እንደምታጋሪና ማን እንደሚያየው እርስዎ ይወስናሉ” ብለው በግልጽ ይናገሩ። አገልግሎቶች የሚያገኙት እርሷ ፈቅዳ ያጋራችውን መረጃ ብቻ መሆኑን ያብራሩ።',
        },
        {
          heading: 'ገደቦችን በግልጽ ይናገሩ',
          body: 'ለሕይወት አስቸኳይ አደጋ ካለ፣ ሰውን ለመጠበቅ ሠራተኞች እርምጃ መውሰድ ሊያስፈልጋቸው ይችላል። ይህን ዝርዝር ከመሰብሰብዎ በፊት ያብራሩ።',
        },
        {
          heading: 'ከሚጠቀሙባቸው ቃላት',
          body: '“ማንም ፈጽሞ አያውቅም” ከማለት ይቆጠቡ። “እያንዳንዱን ክፍል ማን ማየት እንደሚችል አብራራለሁ፣ እንድቆምም መጠየቅ ትችላለህ” ይበሉ።',
        },
      ],
    },
    danger: {
      title: 'አስቸኳይ አደጋ',
      sections: [
        {
          heading: 'ደህንነት መጀመሪያ',
          body: 'አስቸኳይ አደጋ ላይ ልትሆን ከቻለች፣ ወደ ደህንነቱ የተጠበቀ ቦታ እንድትሄድ ይርዷት እና በሚቻልበት ጊዜ የአካባቢ የአደጋ ጊዜ አገልግሎቶችን ያገኙ።',
        },
        {
          heading: 'በወረቀት ስራ አታዘገዩ',
          body: 'አስቸኳይ የሕክምና ወይም የአካላዊ ደህንነት ፍላጎትን ከማስተናገድ በፊት ቅጾችን እንድትሞላ ወይም ሙሉ ታሪኩን እንድትናገር አትጠይቁ።',
        },
        {
          heading: 'በዚህ ማሳያ',
          body: 'በመተግበሪያው ውስጥ ያለው የአደጋ ጊዜ ገጽ ማሳያ ነው። ፖሊስን ወይም ምላሽ ሰጪዎችን አያገኝም። እውነተኛ ማሳወቅ የተረጋገጠ አጋርነትና የሠራተኛ ሂደት ይፈልጋል።',
        },
      ],
    },
    referral: {
      title: 'ሪፈራል ማድረግ',
      sections: [
        {
          heading: 'ከመገናኘት በፊት ፈቃድ',
          body: 'የትኛው አገልግሎት እንዲገናኝ፣ ምን መረጃ እንዲጋራና እንዴት እንዲደረስባት እንደሚፈልግ ያረጋግጡ። ምርጫውን ይመዝግቡ።',
        },
        {
          heading: 'አንድ የጉዳይ ቁጥር',
          body: 'ታሪክዋን እንዳትደግም ያለውን የጉዳይ ቁጥር ይጠቀሙ። ለአንድ ጥያቄ ተደጋጋሚ ጉዳዮች አይፍጠሩ።',
        },
        {
          heading: 'መልሱን ያሳውቁ',
          body: 'ቀጥሎ ምን እንደሚሆንና መቼ መልስ እንደምትጠብቅ ይንገሩ። አገልግሎት ሙሉ ከሆነ፣ ሪፈራሉን ክፍት ከመተው አማራጭ ያቅርቡ።',
        },
      ],
    },
    language: {
      title: 'ቋንቋና ግንኙነት',
      sections: [
        {
          heading: 'ቋንቋዋን ይጠቀሙ',
          body: 'አማርኛ፣ እንግሊዝኛ ወይም የምትመርጠውን ሌላ ቋንቋ ያቅርቡ። አጭር ዓረፍተ ነገሮችን ይጠቀሙ እና መረዳቷን በትንሽ ጥያቄ ያረጋግጡ።',
        },
        {
          heading: 'አስተርጓሚዎች',
          body: 'በሚቻልበት ጊዜ የሰለጠነ አስተርጓሚ ይጠቀሙ። ከቤተሰብ አባል ወይም ከማህበረሰቡ ሰው ጋር ያለ ግልጽ ፈቃዷ አይተርጉሙ።',
        },
        {
          heading: 'የትርጉም ገደቦች',
          body: 'በዚህ ፕሮቶታይፕ ውስጥ ያሉ ትርጉሞች ረቂቅ ናቸው እና ከእውነተኛ አጠቃቀም በፊት በአገር ተወላጅ ተናጋሪዎች መገምገም አለባቸው።',
        },
      ],
    },
    documentation: {
      title: 'እንደገና ሳያሰቃዩ መመዝገብ',
      sections: [
        {
          heading: 'የሚያስፈልገውን ብቻ ይጠይቁ',
          body: 'ለአገልግሎቱ የሚያስፈልገውን አነስተኛ መረጃ ይሰብስቡ። እያንዳንዱ ጥያቄ ለምን እንደሚጠየቅ ያብራሩ እና መመለስ የማትፈልገውን እንድትተው ይፍቀዱ።',
        },
        {
          heading: 'ቃላቷ፣ ፈተና አይደለም',
          body: 'ተጋጭነቶችን አትፈትኑ እና ታሪኩን እንድታረጋግጥ አትጠይቁ። ለማጋራት የመረጠችውን በግልጽና ያለ ፍርድ ይመዝግቡ።',
        },
        {
          heading: 'አቆም እና ያረጋግጡ',
          body: 'እረፍት ያቅርቡ። ስቃይ ምልክቶችን ይከታተሉ። ማቆምና በኋላ መቀጠል ተገቢ ነው።',
        },
      ],
    },
    general: {
      title: 'በሰለባ ላይ ያተኮረ አሠራር',
      sections: [
        {
          heading: 'አምኑ እና አትወቅሱ',
          body: 'በጸጥታና በአክብሮት ይመልሱ። እንደ ወቀሳ የሚሰሙ “ለምን” ጥያቄዎችን ያስወግዱ። ቀጥሎ ምን እንዲሆን እንደምትፈልግ ያተኩሩ።',
        },
        {
          heading: 'እያንዳንዱን ደረጃ ያብራሩ',
          body: 'መረጃውን ማን እንደሚያይ፣ ምን እንደሚሆንና ምን ያህል ጊዜ እንደሚወስድ ይንገሩ። ከሌላ አገልግሎት ጋር ከማጋራትዎ በፊት ይጠይቁ።',
        },
        {
          heading: 'ይህን ናሙና ያረጋግጡ',
          body: 'ይህ የፊት ገጽ የናሙና መልስ ነው፣ የሕግ፣ የሕክምና ወይም የደህንነት ምክር አይደለም። የድርጅትዎን የጸደቀ ሂደት ይከተሉ።',
        },
      ],
    },
  },
};

const KEYWORDS = {
  confidentiality: ['confidential', 'privacy', 'secret', 'consent', 'ሚስጥር', 'ግላዊ'],
  danger: ['danger', 'emergency', 'unsafe', 'police', 'immediate', 'አደጋ', 'አስቸኳይ', 'ፖሊስ'],
  referral: ['referral', 'refer', 'service', 'hospital', 'shelter', 'ሪፈራል', 'አገልግሎት'],
  language: ['language', 'interpret', 'translate', 'amharic', 'english', 'ቋንቋ', 'ትርጉም'],
  documentation: ['document', 'note', 'record', 'statement', 'ሰነድ', 'መዝገብ'],
};

function detectTopic(question) {
  const lower = question.toLowerCase();
  let best = null;
  let bestScore = 0;
  Object.entries(KEYWORDS).forEach(([topic, words]) => {
    const score = words.reduce((total, word) => (lower.includes(word) ? total + 1 : total), 0);
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  });
  return best || 'general';
}

export function getStaffSampleResponse(question, language = 'en') {
  const dictionary = RESPONSES[language] || RESPONSES.en;
  const topic = detectTopic(question);
  return {
    topic,
    source: 'sample',
    ...dictionary[topic],
  };
}
