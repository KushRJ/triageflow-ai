// Bundled labelled sample set — entirely fictional e-commerce / logistics tickets.
// Embedded as a JS module so the app also works from file:// with no fetch.
export const SAMPLE_TICKETS = [
  // Billing
  { id: "S-01", subject: "Double charged for my order", body: "I was double charged ₹2,499 for order ORD-78451 on 12 Dec 2026. My card was charged twice and the invoice shows both charges. Please fix this urgently, my email is priya.sharma@example.com.", labelCategory: "Billing", labelPriority: "P1" },
  { id: "S-02", subject: "Wrong GST amount on invoice", body: "The tax invoice for order ORD-77120 shows GST of ₹540 but it should be ₹270. Please issue a corrected invoice for my billing records.", labelCategory: "Billing", labelPriority: "P3" },
  { id: "S-03", subject: "Subscription renewal price increased", body: "My subscription renewal price increased from $9 to $14 without any notice. Why was my card charged the higher billing amount this month?", labelCategory: "Billing", labelPriority: "P3" },
  // Delivery
  { id: "S-04", subject: "Parcel stuck in transit for 6 days", body: "My parcel for order ORD-90210 has been stuck in transit for 6 days and tracking has not moved. This delivery is urgently needed, please check with the courier immediately. Call me on +91 98765 43210.", labelCategory: "Delivery", labelPriority: "P1" },
  { id: "S-05", subject: "Package delivered to wrong address", body: "The courier delivered my package to the wrong address yesterday. Tracking says delivered but I have not received anything for order ORD-88114.", labelCategory: "Delivery", labelPriority: "P3" },
  { id: "S-06", subject: "When will my shipment arrive?", body: "Hi, just wondering when my shipment will arrive. It was dispatched two days ago and tracking shows it is in transit. No rush, thanks!", labelCategory: "Delivery", labelPriority: "P4" },
  // Damaged Item
  { id: "S-07", subject: "Received damaged phone with cracked screen", body: "I received damaged item today — the phone screen is cracked and the packaging was crushed. Order ORD-65432, paid ₹18,999. This is unusable, please arrange a replacement immediately.", labelCategory: "Damaged Item", labelPriority: "P1" },
  { id: "S-08", subject: "Water bottle leaking and dented", body: "The steel bottle arrived dented and is leaking from the cap. The item is damaged, please advise on replacement for order ORD-61008.", labelCategory: "Damaged Item", labelPriority: "P3" },
  { id: "S-09", subject: "Scratched tabletop", body: "The tabletop has a long scratch and one corner is torn. It looks damaged in transit. Order ORD-59871, amount $120.", labelCategory: "Damaged Item", labelPriority: "P3" },
  // Refund
  { id: "S-10", subject: "Refund not received after return pickup", body: "My return was picked up 7 days ago but the refund of ₹3,750 for order ORD-44321 is still not received. I have been waiting with no response, please escalate this refund.", labelCategory: "Refund", labelPriority: "P2" },
  { id: "S-11", subject: "Cancel order and refund to bank", body: "Please cancel order ORD-43019 and refund ₹1,299 back to my bank account. I ordered the wrong size.", labelCategory: "Refund", labelPriority: "P3" },
  { id: "S-12", subject: "Refund amount is less than expected", body: "I returned two items but the refund amount credited was only ₹800 instead of ₹1,600. Please check the remaining refund for order ORD-41255.", labelCategory: "Refund", labelPriority: "P3" },
  // Account
  { id: "S-13", subject: "Account locked, cannot log in", body: "My account is locked and I am locked out. The password reset link is not working and I urgently need access to my account. Email: arjun.mehta@example.com, phone +91 98110 22334.", labelCategory: "Account", labelPriority: "P1" },
  { id: "S-14", subject: "Change my email address", body: "How do I change my email address on my account? My registered email is old and I want to update my profile to a new one.", labelCategory: "Account", labelPriority: "P4" },
  { id: "S-15", subject: "Update my phone number in profile", body: "Please help me update my phone number in my account profile. The old number is no longer active.", labelCategory: "Account", labelPriority: "P4" },
  // Technical
  { id: "S-16", subject: "App crashes at checkout with error 500", body: "Your app crashes every time I reach checkout and shows error 500. This technical issue is urgent, I cannot complete my purchase right now.", labelCategory: "Technical", labelPriority: "P1" },
  { id: "S-17", subject: "Upload fails on website", body: "The document upload fails repeatedly on your website and the page is not loading fully. There seems to be a bug in the upload form.", labelCategory: "Technical", labelPriority: "P2" },
  { id: "S-18", subject: "OTP not received", body: "OTP not received on my phone when I try to sign in. I have tried three times since morning and the code never arrives.", labelCategory: "Technical", labelPriority: "P3" },
  // Complaint
  { id: "S-19", subject: "Formal complaint about rude support agent", body: "I want to file a formal complaint. Your support agent was rude and unprofessional and hung up on me. This is terrible service, please escalate to a manager immediately.", labelCategory: "Complaint", labelPriority: "P1" },
  { id: "S-20", subject: "Very disappointed with poor service", body: "I am very disappointed and frustrated. I have written three times with no response at all. This poor service is unacceptable and I am angry about being ignored.", labelCategory: "Complaint", labelPriority: "P2" },
  { id: "S-21", subject: "Complaint about staff behaviour at store", body: "A complaint about staff behaviour at your Indiranagar store. The staff were unprofessional and dismissive when I asked for help. Worst service I have experienced.", labelCategory: "Complaint", labelPriority: "P3" },
  // General
  { id: "S-22", subject: "Do you ship internationally?", body: "Hello, a general enquiry — do you ship internationally to Singapore, and what are the charges? No rush, just wondering. Thanks!", labelCategory: "General", labelPriority: "P4" },
  { id: "S-23", subject: "Store hours and gift wrap question", body: "What are your store hours on Sundays? Also, do you offer gift wrap for online orders? This is just a general enquiry.", labelCategory: "General", labelPriority: "P4" },
  { id: "S-24", subject: "Size chart and availability enquiry", body: "I have a question about the size chart for running shoes and whether size 9 is in stock. Please share availability information when convenient.", labelCategory: "General", labelPriority: "P4" },
].map((t) => ({ ...t, text: `${t.subject}. ${t.body}` }));
