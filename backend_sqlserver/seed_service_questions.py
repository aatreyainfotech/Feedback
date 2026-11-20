"""One-time loader: service-wise Manual Feedback questions (English / Telugu / Hindi).

Run on the server with the backend's environment loaded:
    set -a; . /etc/feedback/backend.env; set +a; python seed_service_questions.py
Safe to run again: questions are matched by their report name (label) and never duplicated;
existing questions are only moved to a service while they are still "every service".
"""
import uuid

from server import execute_query

# The existing default questions keep their answers / reports; they are moved to their service.
MOVE_EXISTING = {
    "Darshan experience": ["Darshan"],
    "Queue management": ["Darshan"],
    "Temple cleanliness": ["General"],
    "Staff behaviour": ["General"],
    "Drinking water": ["General"],
}
HIDE_EXISTING = ["Parking facility"]  # not in the service list; hidden (kept for reports), can be switched on again
LAST = "Overall satisfaction"  # stays for every service (1-5 stars = the feedback rating)

NEW_SERVICES = [("Annadanam Hall", "అన్నదాన హాలు", "अन्नदान हॉल", "Prasadam & Annadanam")]

# (service, label, English, Telugu, Hindi) - all Excellent / Good / Average / Poor
QUESTIONS = [
    ("Darshan", "Darshan waiting time", "How was the waiting time for Darshan?", "దర్శనం కోసం వేచి ఉండే సమయం ఎలా ఉంది?", "दर्शन के लिए प्रतीक्षा समय कैसा रहा?"),
    ("Darshan", "Crowd management", "How was the crowd management?", "రద్దీ నిర్వహణ ఎలా ఉంది?", "भीड़ प्रबंधन कैसा था?"),

    ("Seva", "Seva booking process", "How was the Seva booking process?", "సేవ బుకింగ్ ప్రక్రియ ఎలా ఉంది?", "सेवा बुकिंग प्रक्रिया कैसी थी?"),
    ("Seva", "Seva availability", "How was the Seva availability?", "సేవల లభ్యత ఎలా ఉంది?", "सेवा की उपलब्धता कैसी थी?"),
    ("Seva", "Seva staff assistance", "How was the staff assistance during the Seva?", "సేవ సమయంలో సిబ్బంది సహాయం ఎలా ఉంది?", "सेवा के दौरान कर्मचारियों की सहायता कैसी थी?"),
    ("Seva", "Seva arrangements", "How were the Seva arrangements?", "సేవ ఏర్పాట్లు ఎలా ఉన్నాయి?", "सेवा की व्यवस्था कैसी थी?"),

    ("Annadhanam", "Annadanam food quality", "How was the food quality?", "భోజనం నాణ్యత ఎలా ఉంది?", "भोजन की गुणवत्ता कैसी थी?"),
    ("Annadhanam", "Annadanam taste", "How was the taste of the food?", "భోజనం రుచి ఎలా ఉంది?", "भोजन का स्वाद कैसा था?"),
    ("Annadhanam", "Annadanam cleanliness", "How was the cleanliness at Annadanam?", "అన్నదానం వద్ద పరిశుభ్రత ఎలా ఉంది?", "अन्नदान स्थल की स्वच्छता कैसी थी?"),
    ("Annadhanam", "Annadanam serving", "How were the serving arrangements?", "వడ్డించే ఏర్పాట్లు ఎలా ఉన్నాయి?", "परोसने की व्यवस्था कैसी थी?"),
    ("Annadhanam", "Annadanam waiting time", "How was the waiting time for Annadanam?", "అన్నదానం కోసం వేచి ఉండే సమయం ఎలా ఉంది?", "अन्नदान के लिए प्रतीक्षा समय कैसा रहा?"),

    ("Prasadam", "Prasadam quality", "How was the Prasadam quality?", "ప్రసాదం నాణ్యత ఎలా ఉంది?", "प्रसाद की गुणवत्ता कैसी थी?"),
    ("Prasadam", "Prasadam availability", "How was the Prasadam availability?", "ప్రసాదం లభ్యత ఎలా ఉంది?", "प्रसाद की उपलब्धता कैसी थी?"),
    ("Prasadam", "Prasadam distribution", "How were the Prasadam distribution arrangements?", "ప్రసాదం పంపిణీ ఏర్పాట్లు ఎలా ఉన్నాయి?", "प्रसाद वितरण की व्यवस्था कैसी थी?"),

    ("Pooja", "Pooja arrangements", "How were the Pooja arrangements?", "పూజ ఏర్పాట్లు ఎలా ఉన్నాయి?", "पूजा की व्यवस्था कैसी थी?"),
    ("Pooja", "Pooja booking process", "How was the Pooja booking process?", "పూజ బుకింగ్ ప్రక్రియ ఎలా ఉంది?", "पूजा बुकिंग प्रक्रिया कैसी थी?"),
    ("Pooja", "Priest assistance", "How was the priest's assistance?", "పూజారి గారి సహాయం ఎలా ఉంది?", "पुजारी जी की सहायता कैसी थी?"),
    ("Pooja", "Pooja satisfaction", "How satisfied are you with the Pooja?", "పూజతో మీరు ఎంత సంతృప్తి చెందారు?", "पूजा से आप कितने संतुष्ट हैं?"),

    ("Accommodation", "Room cleanliness", "How was the room cleanliness?", "గది పరిశుభ్రత ఎలా ఉంది?", "कमरे की स्वच्छता कैसी थी?"),
    ("Accommodation", "Room availability", "How was the room availability?", "గదుల లభ్యత ఎలా ఉంది?", "कमरों की उपलब्धता कैसी थी?"),
    ("Accommodation", "Room maintenance", "How was the room maintenance?", "గది నిర్వహణ ఎలా ఉంది?", "कमरे का रखरखाव कैसा था?"),
    ("Accommodation", "Accommodation staff behaviour", "How was the staff behaviour at the accommodation?", "వసతి సిబ్బంది ప్రవర్తన ఎలా ఉంది?", "आवास कर्मचारियों का व्यवहार कैसा था?"),

    ("Ticket", "Ticket booking", "How was the ticket booking?", "టికెట్ బుకింగ్ ఎలా ఉంది?", "टिकट बुकिंग कैसी थी?"),
    ("Ticket", "Counter service", "How was the counter service?", "కౌంటర్ సేవ ఎలా ఉంది?", "काउंटर सेवा कैसी थी?"),
    ("Ticket", "Ticket issue time", "How was the time taken to issue the ticket?", "టికెట్ ఇవ్వడానికి పట్టిన సమయం ఎలా ఉంది?", "टिकट जारी करने में लगा समय कैसा था?"),
    ("Ticket", "Ticket staff assistance", "How was the staff assistance at the counter?", "కౌంటర్ వద్ద సిబ్బంది సహాయం ఎలా ఉంది?", "काउंटर पर कर्मचारियों की सहायता कैसी थी?"),

    ("Laddu", "Laddu quality", "How was the Laddu quality?", "లడ్డు నాణ్యత ఎలా ఉంది?", "लड्डू की गुणवत्ता कैसी थी?"),
    ("Laddu", "Laddu taste", "How was the Laddu taste?", "లడ్డు రుచి ఎలా ఉంది?", "लड्डू का स्वाद कैसा था?"),
    ("Laddu", "Laddu availability", "How was the Laddu availability?", "లడ్డు లభ్యత ఎలా ఉంది?", "लड्डू की उपलब्धता कैसी थी?"),
    ("Laddu", "Laddu distribution", "How were the Laddu distribution arrangements?", "లడ్డు పంపిణీ ఏర్పాట్లు ఎలా ఉన్నాయి?", "लड्डू वितरण की व्यवस्था कैसी थी?"),

    ("Annadanam Hall", "Hall cleanliness", "How was the hall cleanliness?", "హాలు పరిశుభ్రత ఎలా ఉంది?", "हॉल की स्वच्छता कैसी थी?"),
    ("Annadanam Hall", "Seating arrangements", "How were the seating arrangements?", "కూర్చునే ఏర్పాట్లు ఎలా ఉన్నాయి?", "बैठने की व्यवस्था कैसी थी?"),
    ("Annadanam Hall", "Hall drinking water", "How was the drinking water in the hall?", "హాలులో త్రాగునీరు ఎలా ఉంది?", "हॉल में पीने का पानी कैसा था?"),
    ("Annadanam Hall", "Serving facilities", "How were the serving facilities?", "వడ్డించే సౌకర్యాలు ఎలా ఉన్నాయి?", "परोसने की सुविधाएँ कैसी थीं?"),

    ("General", "Overall facilities", "How were the overall facilities?", "మొత్తం సౌకర్యాలు ఎలా ఉన్నాయి?", "कुल मिलाकर सुविधाएँ कैसी थीं?"),
]
# "Other": no fixed questions - the devotee writes suggestions / complaints (the form asks for it).

SERVICE_ORDER = ["Darshan", "Seva", "Annadhanam", "Prasadam", "Pooja", "Accommodation", "Ticket", "Laddu", "Annadanam Hall", "General"]


def main():
    for name, te, hi, cat in NEW_SERVICES:
        if not execute_query("SELECT id FROM services WHERE name = ?", (name,), fetch_one=True):
            m = execute_query("SELECT MAX(display_order) AS m FROM services", fetch_one=True)
            execute_query(
                "INSERT INTO services (id, name, display_order, category, name_te, name_hi) VALUES (?, ?, ?, ?, ?, ?)",
                (str(uuid.uuid4()), name, ((m or {}).get('m') or 0) + 1, cat, te, hi),
            )
            print("service added:", name)
    sid = {r['name']: str(r['id']).lower() for r in execute_query("SELECT id, name FROM services", fetch_all=True)}
    missing = {s for s, *_ in QUESTIONS} - set(sid)
    if missing:
        raise SystemExit(f"services not found: {missing}")

    for label, services in MOVE_EXISTING.items():
        execute_query(
            "UPDATE feedback_questions SET service_ids = ? WHERE label = ? AND temple_id IS NULL AND service_ids IS NULL",
            (",".join(sid[s] for s in services), label),
        )
        print("moved:", label, "->", services)
    for label in HIDE_EXISTING:
        execute_query("UPDATE feedback_questions SET is_active = 0 WHERE label = ? AND temple_id IS NULL AND service_ids IS NULL", (label,))
        print("hidden:", label)

    for service, label, en, te, hi in QUESTIONS:
        execute_query(
            """INSERT INTO feedback_questions (id, label, question_en, question_te, question_hi, answer_type, service_ids, display_order, is_active)
               SELECT ?, ?, ?, ?, ?, 'CHOICE', ?, 0, 1 WHERE NOT EXISTS (SELECT 1 FROM feedback_questions WHERE label = ?)""",
            (str(uuid.uuid4()), label, en, te, hi, sid[service], label),
        )

    # order: grouped by service (existing ones first in each group), Overall satisfaction last
    rows = execute_query("SELECT id, label, service_ids, display_order FROM feedback_questions", fetch_all=True) or []
    by_label = {r['label']: r for r in rows}
    ordered = []
    for service in SERVICE_ORDER:
        ordered += [l for l, s in MOVE_EXISTING.items() if service in s]
        ordered += [label for s, label, *_ in QUESTIONS if s == service]
    rest = sorted((r for r in rows if r['label'] not in ordered and r['label'] != LAST), key=lambda r: r['display_order'])
    final = [by_label[l] for l in ordered if l in by_label] + rest + ([by_label[LAST]] if LAST in by_label else [])
    for pos, r in enumerate(final, start=1):
        execute_query("UPDATE feedback_questions SET display_order = ? WHERE id = ?", (pos, r['id']))
    print("questions now:", len(final))


if __name__ == "__main__":
    main()
