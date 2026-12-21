// Every fact on the site, verbatim from astrophotobot.com.au (extracted from their live bundle, 2026-12-20).
// New lines written for this concept only restate these facts (spec §2, no new claims).
import type { Cue } from "./cues.ts";
import type { EventType } from "./form.ts";

export type OccasionSlug = "corporate" | "weddings" | "birthdays" | "private-and-galas";

export interface Occasion {
  slug: OccasionSlug;
  n: string;
  title: string;
  subtitle: string;
  copy: string;
  eventType: EventType;
  cue: Cue;
  /** Hero line on the occasion page; `accent` is set in the italic serif. */
  heroLine: { pre: string; accent: string; post?: string };
  bookLabel: string;
  /** Page published yet? Drop 1 ships Weddings; the others link to booking until Drop 2. */
  live: boolean;
}

export interface Review { name: string; context: string; quote: string; occasions: OccasionSlug[] }

export const site = {
  "name": "Astro Photobot",
  "email": "hello@astrophotobot.com.au",
  "phone": "0435 343 944",
  "phoneHref": "tel:+61435343944",
  "location": "Serving Melbourne, Australia",
  "abn": "24 692 604 112",
  "instagram": "https://www.instagram.com/astrophotobot/",
  "instagramHandle": "@astrophotobot",
  "facebook": "https://www.facebook.com/astrophotobot",
  "tiktok": "https://www.tiktok.com/@astrophotobot",
  "google": {
    "score": "5.0",
    "url": "https://maps.google.com/?cid=12416099448257576050"
  }
} as const;

export const ticker = { text: "2026 dates filling fast", action: "Check availability" } as const;

export const hero = {
  title: "The future of capturing",
  accent: "moments",
  sub: "Meet Astro - a roaming robot that finds the fun, captures the candid and delivers memories instantly.",
  primaryCta: "Book your event",
  secondaryCta: "See how it works",
} as const;

export const notTypical = {
  title: "Not your typical photobooth",
  corner: "Traditional photo booths sit in a corner, waiting.",
  floor: "Astro goes where the fun is - roaming your event, interacting with guests and capturing the moments a traditional booth would miss.",
} as const;

export const features = [
  {
    "title": "Professional Quality",
    "copy": "Professional cameras and lighting deliver sharp, high-quality photos your guests will actually want to keep."
  },
  {
    "title": "Instant Prints + Digital Sharing",
    "copy": "Guests leave with a professional print in hand and a digital copy on their phone."
  },
  {
    "title": "Made for Your Event",
    "copy": "Personalise the robot's welcome screen and photo template to perfectly match your event."
  }
] as const;

export const occasionsTitle = "Perfect for every occasion";

export const occasions: Occasion[] = [
  { slug: "corporate", n: "01", title: "Corporate", subtitle: "Events & Conferences", copy: "Trade shows, product launches and company events. Custom branding turns every photo into shareable marketing your guests hand out themselves.",
    eventType: "Corporate", cue: "corporate", heroLine: { pre: "Every photo becomes shareable", accent: "marketing" }, bookLabel: "Book your corporate event", live: false },
  { slug: "weddings", n: "02", title: "Weddings", subtitle: "Ceremonies & Receptions", copy: "Roaming coverage reaches every table, every dance, every laugh - without your guests leaving their seats.",
    eventType: "Wedding", cue: "wedding", heroLine: { pre: "Every table, every dance, every", accent: "laugh" }, bookLabel: "Book your wedding", live: false },
  { slug: "birthdays", n: "03", title: "Birthdays", subtitle: "Milestones & Celebrations", copy: "Milestone birthdays, anniversaries and special celebrations deserve an experience your guests will remember long after the event ends.",
    eventType: "Birthday", cue: "birthday", heroLine: { pre: "Remembered long after the", accent: "night", post: "ends" }, bookLabel: "Book your celebration", live: false },
  { slug: "private-and-galas", n: "04", title: "Private & Galas", subtitle: "Galas & Special Events", copy: "Fundraisers, award ceremonies and exclusive parties. Astro adds sophistication while quietly capturing the authentic moments.",
    eventType: "Other", cue: "gala", heroLine: { pre: "Sophistication, and the", accent: "authentic", post: "moments" }, bookLabel: "Book your gala", live: false },
];

export const reviewsTitle = "What our customers say";

export const reviews: Review[] = [
  {
    "name": "Themiya Dissanayake",
    "context": "Wedding",
    "quote": "Having Astro Robot at our wedding was the cherry on top of an amazing day. The team were phenomenal from communication, customer service and promptly providing us with digital copies of the photos taken. The robot is super fun to have and our guests enjoyed it thoroughly. I would highly recommend having Astro Robot at not just weddings but also other functions. Thank you team!",
    "occasions": [
      "weddings"
    ]
  },
  {
    "name": "Effie Kitas-vlahos",
    "context": "School cocktail party",
    "quote": "Had these guys do a cocktail party for us at school and it was definately a huge highlight!!! People are still talking about it.\nWould highly recommend them the whole process from start to finish and the follow up afterwards was fantastic. Will definitely use them again. Looking forward to next time. Thank you!!🤩",
    "occasions": [
      "birthdays"
    ]
  },
  {
    "name": "Shankar Pillai",
    "context": "Corporate event",
    "quote": "Just wanted to say how happy we were with the team at Astro Robot Photobooth! We hired these guys for our corporate event last night and it was a huge hit! Shoban and the team were brilliant to deal with. Great communication, they were fantastic at setting up and super friendly. The Astro Photobooth was a massive hit, the picture quality was amazing and the photobooth was able to roam around the venue!! High recommend.",
    "occasions": [
      "corporate"
    ]
  },
  {
    "name": "Shelly Kar",
    "context": "Wedding MC",
    "quote": "I MC’d at a wedding that had astrobot and it was unreal! The crowd were all over it. As soon the bot was introduced to the crowd, the whole wedding party made its way towards it. The interface is simple yet elegant, and having it roll around the event added a really unique touch to the wedding.\n\nI can see it being awesome for corporate events and parties and I saw people of all ages loving the bot. I didn’t realise it also prints the picture out for you then and there too!\n\nDefinitely worth it if you’re throwing a special event!",
    "occasions": [
      "weddings"
    ]
  },
  {
    "name": "Tanila de Silva",
    "context": "Wedding vendor",
    "quote": "I was one of the vendors at a wedding recently where I saw the fun and amazing work by the Astro Robot team!\n\nIt’s super fun, caters to all ages and gives everyone an experience like I haven’t seen before. All this while capturing memories for a lifetime.\n\nHighly recommend and definitely going to get them for my next event!",
    "occasions": [
      "weddings",
      "private-and-galas"
    ]
  },
  {
    "name": "harrish",
    "context": "Event guest",
    "quote": "I recently attended an event that had Astro Photo Booth, and I absolutely loved it. The robot moving around and interacting with guests made it so much more fun than a regular photo booth. It was smooth, fast, and super engaging! everyone was excited to take photos and see them printed instantly. 🔥",
    "occasions": [
      "birthdays",
      "private-and-galas"
    ]
  }
];

/** Scene 4. Beats 1–2 are one guest's burned-in captions in their montage; beat 3 is wordless; 4 is Effie's review. */
export const overheard: { quote: string | null; who: string; clip: "ohAwesome" | "ohBetter" | "ohSpeechless" | null }[] = [
  { quote: "freaking awesome, like what the hell", who: "Guest, on the night", clip: "ohAwesome" },
  { quote: "so much better than a normal photo booth", who: "Same guest, still going", clip: "ohBetter" },
  { quote: null, who: "Speechless", clip: "ohSpeechless" },
  { quote: "People are still talking about it.", who: "Effie K. · School cocktail party", clip: null },
];

export const stepsTitle = "Getting started";
export const steps = [
  {
    "title": "Book",
    "copy": "Choose your date and we’ll confirm availability."
  },
  {
    "title": "Setup",
    "copy": "We arrive early and have Astro set up and ready to go."
  },
  {
    "title": "Capture",
    "copy": "Our team operates Astro as it roams your event, interacting with guests and capturing the fun."
  },
  {
    "title": "Print & Share",
    "copy": "Guests receive instant prints and digital copies on the spot, with a full online gallery after the event."
  }
] as const;

export const inclusionsTitle = "Everything is taken care of";
export const inclusionsLabel = "Included in every booking";
export const inclusions = [
  "Roaming Astro PhotoBot",
  "Unlimited photo sessions",
  "Unlimited instant prints",
  "Instant digital sharing — guests can AirDrop their photo to their phones",
  "Professional camera and lighting",
  "Dedicated on-site attendant managing the robot throughout your event",
  "Custom photo overlay with your names, logo or event branding",
  "Personalised welcome screen greeting your guests",
  "Online gallery shared with you after the event",
  "Full setup and pack down handled by our team",
  "Fully insured and venue-approved"
] as const;
export const pricingNote = "Pricing is quoted to your event — tell us the date, venue and run time.";

export const book = {
  title: "Ready to make your event unforgettable?",
  sub: "Tell us about your event and we'll come back with a custom quote.",
  reachOut: "Reach out directly",
  eventTypes: [
  "Corporate",
  "Wedding",
  "Birthday",
  "Other"
] as EventType[],
  budgets: [
  "$1,000 – $1,500",
  "$1,500 – $2,000",
  "$2,000 – $2,500",
  "$2,500+"
],
  messagePlaceholder: "Tell us about your event...",
  submit: "Send enquiry",
  /** Their own success copy; the concept adds the preview line because nothing is sent. */
  sent: { title: "You're on the list", copy: "Thanks for getting in touch - we'll come back to you within 24 hours.", preview: "This is a concept preview, so nothing was sent." },
};

export const follow = { title: "Follow", sub: "Stay updated with our latest events and captured memories." } as const;

export interface LegalDoc { title: string; blocks: { heading?: string; body: string[]; list?: string[] }[] }

export const legal: { privacy: LegalDoc; terms: LegalDoc } = {
  privacy: {
  "title": "Privacy Policy",
  "blocks": [
    {
      "body": [
        "Astro Robot Photobooths (\"we\", \"us\", \"our\") respects your privacy and is committed to protecting personal information in accordance with the Privacy Act 1988 (Cth) and the Australian Privacy Principles (APPs).",
        "This Privacy Policy explains how we collect, use, store, and disclose personal information through our website and through the operation of our robot photo booth services at events."
      ]
    },
    {
      "heading": "1. What is personal information",
      "body": [
        "Personal information is information or an opinion about an identified individual, or an individual who is reasonably identifiable. This includes names, contact details, and photographs or video images where a person can be identified.",
        "Images captured by our photo booths may constitute personal information."
      ]
    },
    {
      "heading": "2. Personal information we collect",
      "body": [
        "We may collect personal information including, but not limited to:"
      ],
      "list": [
        "Photographs and video images captured at events",
        "Names, email addresses, or phone numbers provided for photo sharing or enquiries",
        "Event information such as event date, venue, and photo templates",
        "Website information including IP address, browser type, and usage data collected through cookies or analytics tools"
      ]
    },
    {
      "heading": "3. How we collect personal information",
      "body": [
        "We collect personal information when:"
      ],
      "list": [
        "You interact with or use our robot photo booth at an event",
        "You scan a QR code or access a digital photo gallery",
        "You provide contact details for photo delivery or enquiries",
        "You contact us via our website, email, phone, or in person",
        "You visit or interact with our website"
      ]
    },
    {
      "body": [
        "Where reasonable and practicable, we collect personal information directly from you."
      ]
    },
    {
      "heading": "4. Consent",
      "body": [
        "By using our robot photo booth, accessing photo galleries, or providing personal information, you consent to the collection, use, and disclosure of your personal information in accordance with this Privacy Policy.",
        "Consent may be obtained through:"
      ],
      "list": [
        "On-screen prompts displayed on the photo booth",
        "Signage displayed at events",
        "Verbal explanation by staff",
        "Written or digital consent forms where applicable"
      ]
    },
    {
      "body": [
        "If you do not consent, you should not participate in the use of the photo booth."
      ]
    },
    {
      "heading": "5. How we use personal information",
      "body": [
        "We may use personal information to:"
      ],
      "list": [
        "Capture, print, and deliver event photos",
        "Provide digital galleries, QR access, and sharing features",
        "Communicate with clients or participants where requested",
        "Administer, operate, and improve our services",
        "Use images for promotional or marketing purposes"
      ]
    },
    {
      "heading": "6. Disclosure of personal information",
      "body": [
        "We may share personal information with:"
      ],
      "list": [
        "Event organisers or venues where this is necessary to deliver our services",
        "Some service providers we use may operate or store data outside Australia",
        "Service providers who support our business operations, including providers of photo booth software, cloud hosting, website services, printing, payment processing, and email or communications systems",
        "Government bodies, courts, or law enforcement agencies where disclosure is required or permitted by law"
      ]
    },
    {
      "heading": "7. Storage and security",
      "body": [
        "We take reasonable steps to protect personal information from misuse, loss, unauthorised access, modification, or disclosure.",
        "While we make reasonable efforts to protect personal information, the transmission of information over the internet and electronic storage systems carries inherent risks. As such, we cannot guarantee the security of information transmitted to or from us, and any transmission occurs at your own risk."
      ]
    },
    {
      "heading": "8. Retention of personal information",
      "body": [
        "Personal information is retained only for as long as reasonably necessary to fulfil the purposes outlined in this Privacy Policy or as required by law."
      ]
    },
    {
      "heading": "9. Website cookies",
      "body": [
        "Our website may use cookies and analytics tools to improve functionality and user experience. You can manage or disable cookies through your browser settings."
      ]
    },
    {
      "heading": "10. Correction and deletion",
      "body": [
        "You may request:"
      ],
      "list": [
        "Correction of inaccurate or outdated information",
        "Deletion of images or personal data"
      ]
    },
    {
      "heading": "11. Complaints",
      "body": [
        "If you have a complaint about how we handle personal information, we encourage you to contact us so we can attempt to resolve the issue promptly and fairly."
      ]
    },
    {
      "heading": "12. Changes to this Privacy Policy",
      "body": [
        "We may update this Privacy Policy from time to time. The most current version will always be published on our website."
      ]
    },
    {
      "heading": "13. Contact us",
      "body": [
        "If you have any questions about this Privacy Policy, or wish to make a request or complaint, please contact us at hello@astrophotobot.com.au"
      ]
    }
  ]
},
  terms: {
  "title": "Terms of Service",
  "blocks": [
    {
      "body": [
        "These Terms and Conditions (\"Terms\") govern the use of the services provided by Astro Robot Photobooths (\"we\", \"us\", \"our\"), including the hire and operation of robotic photo booth equipment and related services (\"Services\").",
        "By booking our Services, hosting our equipment, or participating in the use of our robot photo booth, you agree to be bound by these Terms. If you do not agree to these Terms, you must not use the Services."
      ]
    },
    {
      "heading": "Services",
      "body": [
        "Astro Robot Photobooths provides robot photo booth hire services for events including, but not limited to, weddings, private parties, corporate events, brand activations, and public venues.",
        "Our Services may include:"
      ],
      "list": [
        "Hire of the robot photo booth and associated equipment",
        "Setup and pack-down of equipment",
        "On-site attendant (where included in the selected package)"
      ]
    },
    {
      "body": [
        "Service inclusions are confirmed at the time of booking and may vary depending on the package selected."
      ]
    },
    {
      "heading": "Reservations",
      "body": [
        "To make a reservation, clients must complete an online booking form or contact us directly. A booking is confirmed once a deposit or full payment has been received and written confirmation has been issued.",
        "A deposit is required to secure the booking and is non-refundable. The remaining balance must be paid no later than 14 days prior to the event date, unless otherwise agreed in writing.",
        "Where possible, and at our discretion, clients may request a credit or voucher for future events in place of cancellation."
      ]
    },
    {
      "heading": "Payment",
      "body": [
        "Payments may be made using approved payment methods communicated at the time of booking. If payment is not received by the required due date, Astro Robot Photobooths reserves the right to cancel the booking without further notice."
      ]
    },
    {
      "heading": "Cancellation and refunds",
      "body": [
        "If a client needs to cancel a booking, written notice must be provided."
      ],
      "list": [
        "Deposits are non-refundable",
        "If cancellation occurs more than 14 days before the event date, any remaining balance paid may be refunded",
        "If cancellation occurs within 14 days of the event date, no refunds will be issued"
      ]
    },
    {
      "body": [
        "All cancellation and refund matters are subject to our Booking, Cancellation & Refund Policy."
      ]
    },
    {
      "heading": "Use of the photo booth",
      "body": [
        "All participants use the robot photo booth voluntarily and at their own risk. By using the photo booth, participants consent to being photographed or recorded and confirm they have permission from all individuals in their group to participate.",
        "Astro Robot Photobooths reserves the right to refuse service or suspend operation where behaviour is unsafe, abusive, or poses a risk to equipment or individuals."
      ]
    },
    {
      "heading": "Liability",
      "body": [
        "To the maximum extent permitted by law, Astro Robot Photobooths is not liable for:"
      ],
      "list": [
        "Loss or damage to personal property left in or around the photo booth",
        "Injury arising from misuse of the photo booth or failure to follow instructions",
        "Issues caused by factors beyond our reasonable control"
      ]
    },
    {
      "body": [
        "Nothing in these Terms limits rights under the Australian Consumer Law."
      ]
    },
    {
      "heading": "Indemnification",
      "body": [
        "You agree to indemnify and hold harmless Astro Robot Photobooths, its employees, contractors, and agents from any claims, damages, losses, or expenses arising from:"
      ],
      "list": [
        "Your use of the Services",
        "Breach of these Terms",
        "Damage caused by guests, venue staff, or third parties under your control"
      ]
    },
    {
      "heading": "Changes to the Terms",
      "body": [
        "Astro Robot Photobooths reserves the right to update or modify these Terms at any time. Continued use of the Services following any changes constitutes acceptance of the updated Terms."
      ]
    },
    {
      "heading": "Governing law",
      "body": [
        "These Terms and the use of our Services are governed by and construed in accordance with the laws of Victoria, Australia, without regard to conflict of law principles."
      ]
    },
    {
      "heading": "Contact us",
      "body": [
        "If you have any questions or concerns about these Terms or our Services, please contact us at: hello@astrophotobot.com.au"
      ]
    }
  ]
},
};
