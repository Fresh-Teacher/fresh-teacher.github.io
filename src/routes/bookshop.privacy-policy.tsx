import { bookshopHead } from '@/lib/bookshop/seo';
import type { CSSProperties } from "react";
import { createFileRoute } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/privacy-policy.css?raw";

export const Route = createFileRoute("/bookshop/privacy-policy")({
  head: () => bookshopHead({ path: "/bookshop/privacy-policy", title: "Privacy Policy | Fresh Teacher’s Bookshop, Kampala" }),
  staticData: { sitemap: true, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {

  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main">
        <ImportedSectionPrivacyPolicy />
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}

function ImportedSectionPrivacyPolicy() {
  return (
    <section className="in doc mx-auto max-w-[760px]" style={{ paddingBlock: "clamp(28px, 5vw, 64px) clamp(48px, 7vw, 96px)" } as CSSProperties}>
      <h1 className="text-[clamp(34px,5.4vw,60px)]">Privacy Policy</h1>
      <p>Fresh Teacher’s Bookshop, located in Kampala, Uganda, is committed to protecting the privacy and security of your personal information. This Privacy Policy outlines how we collect, use, store, disclose, and protect your information when you use our website, make purchases, or interact with our services. By accessing our website or providing your personal information, you consent to the practices described in this policy. Fresh Teacher’s Bookshop reserves the right to update or modify this Privacy Policy at any time, with changes effective upon posting to our website. Your continued use of our services after such changes constitutes acceptance of the revised policy.</p>
      <h2>Information We Collect</h2>
      <p>We collect information to provide and improve our services, process orders, and communicate with you. The types of information we may collect include:</p>
      <li className="my-[8px] mx-0">Contact Information: Name, email address, phone number, and shipping/billing address provided during account creation, order placement, or customer service interactions.</li>
      <li className="my-[8px] mx-0">Payment Information: Credit/debit card details, mobile money details, or other payment information processed through secure payment gateways. We do not store full payment details on our servers.</li>
      <li className="my-[8px] mx-0">Account Information: Username, password, and order history associated with your Fresh Teacher’s Bookshop account.</li>
      <li className="my-[8px] mx-0">Browsing Data: IP address, browser type, operating system, referring URLs, and pages visited on our website, collected through cookies, web beacons, or similar technologies.</li>
      <li className="my-[8px] mx-0">Usage Data: Information about how you interact with our website, such as search queries, time spent on pages, and items added to your cart.</li>
      <li className="my-[8px] mx-0">Aggregated Data: Statistical or anonymized data derived from user interactions, used for analytics and improving our services.</li>
      <h2>How We Collect Information</h2>
      <p>We collect information through the following methods:</p>
      <li className="my-[8px] mx-0">Directly from You: When you create an account, place an order, contact customer service, or subscribe to our newsletter.</li>
      <li className="my-[8px] mx-0">Automatically: Through cookies, server logs, and other tracking technologies when you visit our website. You may manage cookie preferences through your browser settings.</li>
      <li className="my-[8px] mx-0">Third Parties: From payment processors, shipping partners, or analytics providers, subject to their respective privacy policies.</li>
      <h2>How We Use Your Information</h2>
      <p>Fresh Teacher’s Bookshop uses your information for the following purposes:</p>
      <li className="my-[8px] mx-0">Order Processing: To process and fulfill your orders, including payment processing, shipping, and order confirmation.</li>
      <li className="my-[8px] mx-0">Customer Service: To respond to inquiries, provide support, and resolve issues via email (freshteacheruganda256@gmail.com) or phone (+256786812837).</li>
      <li className="my-[8px] mx-0">Account Management: To manage your account, maintain order history, and provide personalized recommendations.</li>
      <li className="my-[8px] mx-0">Marketing and Communications: To send promotional emails, newsletters, or updates about our products and services, with your consent where required by law. You may opt out of marketing communications at any time by following the unsubscribe instructions in our emails.</li>
      <li className="my-[8px] mx-0">Website Improvement: To analyze website usage, enhance functionality, and optimize user experience through aggregated and anonymized data.</li>
      <li className="my-[8px] mx-0">Legal Compliance: To comply with applicable laws, regulations, or legal processes, such as responding to court orders or tax requirements.</li>
      <h2>How We Share Your Information</h2>
      <p>Fresh Teacher’s Bookshop does not sell, rent, or trade your personal information to third parties for marketing purposes. We may share your information in the following circumstances:</p>
      <li className="my-[8px] mx-0">Service Providers: With trusted third-party providers who assist with payment processing, shipping, website hosting, analytics, or customer service. These providers are contractually obligated to protect your information and use it only for the services they provide.</li>
      <li className="my-[8px] mx-0">Legal Requirements: When required by law, such as to comply with a subpoena, court order, or other legal process, or to protect the rights, property, or safety of Fresh Teacher’s Bookshop, our customers, or the public.</li>
      <li className="my-[8px] mx-0">Business Transfers: In the event of a merger, acquisition, or sale of all or part of our business, your information may be transferred as part of the transaction, subject to confidentiality agreements.</li>
      <h2>Data Security</h2>
      <p>We implement reasonable technical, administrative, and physical safeguards to protect your personal information from unauthorized access, loss, misuse, or alteration. These measures include:</p>
      <li className="my-[8px] mx-0">Secure Sockets Layer (SSL) encryption for data transmission.</li>
      <li className="my-[8px] mx-0">Secure storage of sensitive information in encrypted formats.</li>
      <li className="my-[8px] mx-0">Restricted access to personal information, limited to authorized personnel only.</li>
      <p>Despite these measures, no online system is completely secure. Fresh Teacher’s Bookshop shall not be liable for any losses, damages, or costs arising from unauthorized access to or breaches of your information, except where such incidents result from our gross negligence or wilful misconduct.</p>
      <h2>Data Retention</h2>
      <p>We retain your personal information only for as long as necessary to fulfil the purposes outlined in this Privacy Policy, including:</p>
      <li className="my-[8px] mx-0">Order Data: Retained for a period of 7 years to comply with tax and accounting regulations in Uganda.</li>
      <li className="my-[8px] mx-0">Account Information: Retained until you request deletion of your account, unless required for legal or operational purposes.</li>
      <li className="my-[8px] mx-0">Browsing Data: Retained for up to 12 months for analytics purposes, unless anonymized.</li>
      <p>Upon expiration of the retention period or upon your request, we will delete or anonymize your information, subject to applicable legal requirements.</p>
      <h2>Your Rights and Choices</h2>
      <p>As a user of our services, you have the following rights, subject to applicable laws:</p>
      <li className="my-[8px] mx-0">Access: Request a copy of the personal information we hold about you.</li>
      <li className="my-[8px] mx-0">Correction: Request correction of inaccurate or incomplete information.</li>
      <li className="my-[8px] mx-0">Deletion: Request deletion of your personal information, subject to legal retention obligations.</li>
      <li className="my-[8px] mx-0">Opt-Out: Unsubscribe from marketing communications by clicking the unsubscribe link in our emails or contacting us directly.</li>
      <li className="my-[8px] mx-0">Cookies: Manage cookie preferences through your browser settings or by opting out of non-essential cookies on our website.</li>
      <p>To exercise any of these rights, please contact us at freshteacheruganda256@gmail.com or +256786812837. We will respond to your request within 30 days, subject to verification of your identity.</p>
      <h2>International Data Transfers</h2>
      <p>For international orders, your personal information may be transferred to and processed in countries outside Uganda, such as for payment processing or shipping. These transfers are conducted in compliance with applicable data protection laws, using safeguards such as contractual agreements with third-party providers to ensure your information is protected. By placing an international order, you consent to such transfers.</p>
      <h2>Cookies</h2>
      <p>Our website uses cookies and similar technologies to enhance functionality, analyse usage, and deliver personalized content. Cookies may include:</p>
      <li className="my-[8px] mx-0">Essential Cookies: Necessary for website operation, such as maintaining your session or cart contents.</li>
      <li className="my-[8px] mx-0">Analytics Cookies: Used to collect anonymized data on website usage.</li>
      <li className="my-[8px] mx-0">Marketing Cookies: Used to deliver targeted advertisements, with your consent.</li>
      <p>You may disable cookies through your browser settings, but this may limit certain website functionalities. For more information, please review our Cookie Policy on our website.</p>
      <h2>Third-Party Links</h2>
      <p>Our website may contain links to third-party websites, such as payment gateways or social media platforms. Fresh Teacher’s Bookshop is not responsible for the privacy practices or content of these websites. We encourage you to review the privacy policies of any third-party sites you visit.</p>
      <h2>Governing Law</h2>
      <p>This Privacy Policy is governed by the laws of Uganda. Any disputes arising from this policy or our handling of your personal information shall be subject to the exclusive jurisdiction of the courts in Kampala, Uganda.</p>
      <h2>Contact Information</h2>
      <p>For any questions, concerns, or requests regarding this Privacy Policy or our data practices, please contact our customer service team:</p>
      <li className="my-[8px] mx-0">Email: freshteacheruganda256@gmail.com</li>
      <li className="my-[8px] mx-0">Phone: +256786812837</li>
      <li className="my-[8px] mx-0">Hours: Monday through Friday, 9:00 AM to 5:00 PM East Africa Time (EAT)</li>
      <li className="my-[8px] mx-0">Address: Fresh Teacher’s Bookshop, Kampala, Uganda</li>
      <h2>Entire Agreement</h2>
      <p>This Privacy Policy, together with our Terms and Conditions, Shipping Policy, and Return and Exchange Policy, constitutes the entire agreement between you and Fresh Teacher’s Bookshop regarding the collection, use, and protection of your personal information. This policy supersedes any prior agreements or understandings, whether written or oral, relating to the subject matter herein.</p>
      <p>Fresh Teacher’s Bookshop reserves the right to update or modify this Privacy Policy at any time. Changes will be effective upon posting to our website, and your continued use of our services constitutes acceptance of the updated policy.</p>
    </section>
  );
}
