import { bookshopHead } from '@/lib/bookshop/seo';
import type { CSSProperties } from "react";
import { createFileRoute } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/terms-conditions.css?raw";

export const Route = createFileRoute("/bookshop/terms-conditions")({
  head: () => bookshopHead({ path: "/bookshop/terms-conditions", title: "Terms and Conditions | Fresh Teacher’s Bookshop, Kampala" }),
  staticData: { sitemap: true, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {

  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main">
        <ImportedSectionTermsAndConditions />
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}

function ImportedSectionTermsAndConditions() {
  return (
    <section className="in doc mx-auto max-w-[760px]" style={{ paddingBlock: "clamp(28px, 5vw, 64px) clamp(48px, 7vw, 96px)" } as CSSProperties}>
      <h1 className="text-[clamp(34px,5.4vw,60px)]">Terms and Conditions</h1>
      <h2>Introduction</h2>
      <p>These Terms and Conditions ("Terms") govern your access to and use of the Fresh Teacher’s Bookshop online platform, operated from Kampala, Uganda, including all purchases, transactions, and interactions conducted through our website. By accessing our website, creating an account, or placing an order, you agree to be bound by these Terms in their entirety. If you do not agree with any provision of these Terms, you must refrain from using our website or services. Fresh Teacher’s Bookshop reserves the right to amend or update these Terms at its sole discretion, with changes becoming effective immediately upon posting to our website. Continued use of our services following such changes constitutes your acceptance of the revised Terms.</p>
      <h2>Use of the Website</h2>
      <p>To use our website or make purchases, you must be in need of our services or have the explicit consent of a legal guardian. By using our services, you represent and warrant that you meet these eligibility requirements. You are solely responsible for maintaining the confidentiality of your account credentials, including your username and password, and for all activities conducted under your account. You agree to notify Fresh Teacher’s Bookshop immediately of any unauthorized use of your account or any other security breach. Fresh Teacher’s Bookshop shall not be liable for any losses or damages arising from your failure to safeguard your account information. You agree not to engage in any of the following activities:</p>
      <li className="my-[8px] mx-0">Using the website for any unlawful or fraudulent purpose.</li>
      <li className="my-[8px] mx-0">Infringing upon the intellectual property rights of Fresh Teacher’s Bookshop or third parties.</li>
      <li className="my-[8px] mx-0">Attempting to interfere with the website’s functionality, including but not limited to introducing malware, viruses, or other harmful code.</li>
      <li className="my-[8px] mx-0">Engaging in any activity that disrupts or impairs the performance of our services or servers.</li>
      <li className="my-[8px] mx-0">Attempting to gain unauthorized access to our systems or customer data.</li>
      <p>Violation of these prohibitions may result in immediate termination of your access to the website and potential legal action.</p>
      <h2>Orders and Payments</h2>
      <p>Fresh Teacher’s Bookshop is a listing service. It does not own, stock or sell the items shown, and it does not take orders or payment for them. When you buy an item, your agreement is with the bookshop named as the seller. Prices and availability come from sellers’ websites and may have changed, so confirm them with the seller before you pay.</p>
      <h2>Shipping and Delivery</h2>
      <p>Delivery is arranged between you and the seller, who sets the cost and timing. Agree these with the seller before you pay.</p>
      <h2>Returns and Exchanges</h2>
      <p>Returns, exchanges and refunds are handled by the seller under the seller’s own policy. Ask for that policy before you buy. Nothing here takes away the rights the law gives you.</p>
      <h2>Intellectual Property</h2>
      <p>All content on the Fresh Teacher’s Bookshop website, including but not limited to text, images, logos, designs, product descriptions, and software, is the exclusive property of Fresh Teacher’s Bookshop or its licensors and is protected by copyright, trademark, and other intellectual property laws of Uganda and applicable international jurisdictions. You are granted a limited, non-exclusive, non-transferable license to access and use the website for personal, non-commercial purposes. You may not reproduce, distribute, modify, or create derivative works from any content on our website without prior written consent from Fresh Teacher’s Bookshop, except as permitted by law.</p>
      <h2>General Disclaimer</h2>
      <p>Fresh Teacher’s Bookshop strives to provide accurate and up-to-date information on our website, including product descriptions, pricing, and availability. However, we do not warrant that such information is free from errors, omissions, or inaccuracies. All content and services are provided on an "as is" and "as available" basis, without warranties of any kind, whether express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose, or non-infringement. To the fullest extent permitted by law, Fresh Teacher’s Bookshop, its affiliates, officers, directors, employees, and agents shall not be liable for any losses, damages, or costs incurred by you or any third party arising from the use of our website, products, or services, whether direct, indirect, incidental, consequential, or punitive. This includes, but is not limited to, losses due to product defects, shipping delays, data breaches, or reliance on website content. By engaging with our services, you acknowledge and agree that any risks associated with transactions, including financial losses, are borne solely by you, and Fresh Teacher’s Bookshop is expressly indemnified against any claims or liabilities that may arise, except where such losses are directly caused by our gross negligence or wilful misconduct. In no event shall Fresh Teacher’s Bookshop’s total liability for any claim arising from or related to your use of our website or products exceed the amount paid by you for the specific order giving rise to the claim. This limitation applies to all claims, including but not limited to breach of contract, tort, negligence, or any other legal theory. Fresh Teacher’s Bookshop shall not be liable for any indirect, incidental, special, or consequential damages, including loss of profits, revenue, data, or goodwill, even if advised of the possibility of such damages. Your use of our website and services is governed by our Privacy Policy, which details how we collect, store, use, and protect your personal information. By using our website, you consent to the practices described in the Privacy Policy. Fresh Teacher’s Bookshop implements reasonable measures to safeguard your data but is not liable for unauthorized access or breaches caused by third parties or circumstances beyond our control.</p>
      <h2>Governing Law and Dispute Resolution</h2>
      <p>These Terms and any disputes arising from your use of our website or services shall be governed by and construed in accordance with the laws of Uganda, without regard to its conflict of law principles. In the event of a dispute, you agree to first contact Fresh Teacher’s Bookshop at freshteacheruganda256@gmail.com to attempt an amicable resolution. If a resolution cannot be reached within 30 days, any legal action shall be subject to the exclusive jurisdiction of the courts in Kampala, Uganda. You agree to waive any right to pursue disputes in any other jurisdiction or through class action proceedings.</p>
      <h2>Termination</h2>
      <p>Fresh Teacher’s Bookshop reserves the right to suspend or terminate your access to our website or services at any time, without notice, for any reason, including but not limited to violation of these Terms, suspected fraudulent activity, or conduct deemed harmful to our business or other users. Upon termination, your right to use our website ceases immediately, and any outstanding obligations, such as payment for orders, remain enforceable.</p>
      <h2>Force Majeure</h2>
      <p>Fresh Teacher’s Bookshop shall not be liable for any failure or delay in performing its obligations under these Terms due to events beyond its reasonable control, including but not limited to natural disasters, war, terrorism, government actions, labour strikes, or disruptions in supply chains, transportation, or internet services. In such cases, we will make reasonable efforts to notify you of delays and resume performance as soon as practicable.</p>
      <h2>Indemnification</h2>
      <p>You agree to indemnify, defend, and hold harmless Fresh Teacher’s Bookshop, its affiliates, officers, directors, employees, and agents from any claims, liabilities, damages, or expenses (including reasonable legal fees) arising from your use of our website, violation of these Terms, or infringement of any third-party rights, including intellectual property rights.</p>
      <h2>Severability</h2>
      <p>If any provision of these Terms is found to be invalid or unenforceable by a court of competent jurisdiction, such provision shall be severed, and the remaining provisions shall remain in full force and effect. The invalid provision shall be replaced with a valid one that most closely reflects the original intent.</p>
      <h2>Waiver</h2>
      <p>No failure or delay by Fresh Teacher’s Bookshop in exercising any right or remedy under these Terms shall constitute a waiver of that right or remedy. Any waiver must be in writing and signed by an authorized representative of Fresh Teacher’s Bookshop.</p>
      <h2>Contact Information</h2>
      <p>For any questions, concerns, or inquiries regarding these Terms and Conditions or our services, please contact our customer service team:</p>
      <li className="my-[8px] mx-0">Email: freshteacheruganda256@gmail.com</li>
      <li className="my-[8px] mx-0">Phone: +256786812837</li>
      <li className="my-[8px] mx-0">Hours: Monday through Friday, 9:00 AM to 5:00 PM East Africa Time (EAT)</li>
      <li className="my-[8px] mx-0">Address: Fresh Teacher’s Bookshop, Kampala, Uganda</li>
      <h2>Entire Agreement</h2>
      <p>These Terms, together with our Shipping Policy, Return and Exchange Policy, and Privacy Policy, constitute the entire agreement between you and Fresh Teacher’s Bookshop regarding the use of our website and services. These documents supersede any prior agreements, understandings, or representations, whether written or oral, relating to the subject matter herein. Fresh Teacher’s Bookshop reserves the right to update or modify these Terms and Conditions at any time. Changes will be effective upon posting to our website, and your continued use of our services constitutes acceptance of the updated Terms.</p>
    </section>
  );
}
