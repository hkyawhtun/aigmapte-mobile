/**
 * PTE FAQs — from the website's translation files (https://aigmapte.com/locales/{en,my}/faq.json)
 * and the links shown under each answer (Nov 2026). English grammar lightly copy-edited and inline
 * URLs moved to `link`; meaning unchanged. Keep in sync with the website.
 */
export type FaqLang = 'en' | 'my';
export type Faq = { id: string; q: Record<FaqLang, string>; a: Record<FaqLang, string>; link?: string };

export const FAQS: Faq[] = [
  {
    id: 'what',
    q: { en: 'What is PTE Academic?', my: 'PTE Academics ဆိုသည်မှာ ဘာလဲ?' },
    a: {
      en: 'Pearson Test of English Academic (PTE Academic) is an international computer-based English language test. It provides a measure of a test taker’s language ability to assist education institutions and professional and government organizations that require a standard of academic English language proficiency for admission purposes.',
      my: 'Pearson Test of English Academic (PTE Academic) သည် ကမ္ဘာလုံးဆိုင်ရာ ကွန်ပျူတာသုံး အင်္ဂလိပ်ဘာသာစကား စမ်းသပ်မှု စာမေးပွဲဖြစ်သည်။ ယင်းသည် စာမေးပွဲဖြေဆိုသူ၏ ဘာသာစကားကျွမ်းကျင်မှုအား တိုင်းတာပေးနိုင်ပြီး၊ ပညာရေးအဖွဲ့အစည်းများနှင့် ပရော်ဖက်ရှင်နယ် အဖွဲ့အစည်းများ၊ အစိုးရအဖွဲ့အစည်းများမှ ဝင်ခွင့်ပေးရန်အတွက် လိုအပ်သော ပညာရေးဆိုင်ရာ အင်္ဂလိပ်ဘာသာစကား ကျွမ်းကျင်မှုစံနှုန်းကို စမ်းသပ်ရာတွင် အသုံးပြုနိုင်ပါသည်။',
    },
  },
  {
    id: 'score',
    q: { en: 'How is PTE Academic scored?', my: 'PTE Academics ကို မည်သို့ အမှတ်ပေးသလဲ?' },
    a: {
      en: 'PTE Academic is scored based on complex Algorithms that were trained by testing a data sample of over 10,000 students with over 120 native languages. A granular score scales from 10 to 90.',
      my: 'PTEကိုရှုပ် ထွေးသော အယ်လဂိုရစ်ပေါ်‌‌တွင် အခြေခံပြီး အမှတ်‌ပေးထားပါတယ်။ အယ်လဂိုရစ်များကို ရိုးရာဘာသာစကား ၁၂၀ ကျော်ရှိသော ကျောင်းသား ၁၀,၀၀၀ ကျော်၏ ဒေတာနမူနာများကို စမ်းသပ်ခြင်းဖြင့် လေ့ကျင့်စေထားသည်။ အသေးစိတ်အဆင့်မှတ်ပေးခြင်းသည် ၁၀ မှ ၉၀ အထိ တိုင်းတာပေးပါသည်။',
    },
  },
  {
    id: 'price',
    q: { en: 'How much does the PTE Academic cost?', my: 'PTE Academics ၏ စျေးနှုန်းဘယ်လောက်လဲ?' },
    a: {
      en: 'The cost of PTE Academic is different from country to country. You can check the detailed price on the Pearson website.',
      my: 'PTE Academic စာမေးပွဲ၏ ကုန်ကျစရိတ်သည် နိုင်ငံအလိုက် ကွဲပြားပါသည်။ အသေးစိတ်စျေးနှုန်းများကို Pearson ဝက်ဘ်ဆိုက်မှတစ်ဆင့် စစ်ဆေးနိုင်ပါသည်။',
    },
    link: 'https://pearsonpte.com/test-centers-and-fees',
  },
  {
    id: 'book',
    q: { en: 'Where can I book my PTE Academic test?', my: 'PTE Academic စာမေးပွဲကို ဘယ်နေရာမှာ ကြိုတင်စာရင်းသွင်းနိုင်မလဲ?' },
    a: {
      en: 'The locations of PTE Academic are different from country to country. You can check the detailed info in the following article.',
      my: 'PTE Academic စာမေးပွဲကျင်းပရာနေရာများသည် နိုင်ငံအလိုက် ကွဲပြားပါသည်။ အသေးစိတ်အချက်အလက်များကို အောက်ပါဆောင်းပါးမှာ စစ်ဆေးနိုင်ပါသည်။',
    },
    link: 'https://www.pearsonpte.com/articles/how-to-book-your-pte-academic-exam',
  },
];
