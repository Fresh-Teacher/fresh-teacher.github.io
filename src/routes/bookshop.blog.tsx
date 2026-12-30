import { bookshopHead } from '@/lib/bookshop/seo';
import type { CSSProperties } from "react";
import { createFileRoute } from "@tanstack/react-router";
import capturedCSS from "../styles/bookshop/pages/blog.css?raw";

export const Route = createFileRoute("/bookshop/blog")({
  head: () => bookshopHead({ path: "/bookshop/blog", title: "Blog | Fresh Teacher’s Bookshop, Kampala" }),
  staticData: { sitemap: true, importedDocument: { html: { "lang": "en" }, body: {  } } },
  component: Index,
});

function Index() {

  return (
    <>
      <style>{capturedCSS}</style>
    <style>{"@layer imported-inline{@media(max-width:767px){[data-import-mobile-style=\"0\"]{transform:none!important;}}}"}</style>
      <main id="main">
        <ImportedSectionFromTheShop />
      </main>
      <div className="h-px overflow-hidden absolute w-px [clip-path:inset(50%)]" id="say" role="status" aria-live="polite" />
    </>
  );
}

function ImportedSectionFromTheShop() {
  return (
    <section className="in mx-auto max-w-[1320px]" style={{ paddingBlock: "clamp(28px, 5vw, 64px) clamp(48px, 7vw, 96px)" } as CSSProperties}>
      <h1 className="text-[clamp(34px,5.4vw,60px)]">From the shop</h1>
      <div style={{ marginTop: "30px" }}>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/top-bookshops-in-kampala-your-guide-to-local-literary-treasures">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Top Bookshops in Kampala: Your Guide to Local Literary Treasures</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>If you love books as much as I do, then exploring the vibrant bookshops in Kampala is a must. Whether you are a student hunting for textbooks, a parent looking for children’s stories, or an educator seeking teaching resources, Kampala’s local bookshops offer a rich variety of options. I’m excited to share some of the best spots where you can find everything from academic materials to inspiring reads. Let’s dive into the world of books right here in the heart of Uganda’s capital. Discovering...</p>
          </span>
          <span>9 August 2026</span>
        </a>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/discover-top-academic-bookshops-in-kampala">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Discover Top Academic Bookshops in Kampala</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>Finding the right academic resources can make a huge difference in your learning journey. Whether you are a student, a parent supporting your child, or an educator preparing lessons, having access to quality books and materials is essential. Kampala, the vibrant capital city, offers a variety of academic bookshops that cater to all educational levels. Today, I want to take you on a tour of some of the best places to find textbooks, reference materials, and study aids that will help you excel....</p>
          </span>
          <span>8 August 2026</span>
        </a>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/guide-to-buying-school-supplies-in-uganda">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Guide to Buying School Supplies in Uganda</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>Starting a new school term or year is always exciting. Whether you are preparing for primary school, secondary school, or university, having the right school supplies can make a big difference in your learning experience. I want to share with you a warm and practical guide to help you navigate the process of buying school supplies in Uganda. Together, we will explore what to look for, where to find quality materials, and how to make smart choices that fit your needs and budget. Understanding...</p>
          </span>
          <span>8 August 2026</span>
        </a>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/discovering-the-best-local-bookshops-in-kampala">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Discovering the Best Local Bookshops in Kampala</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>If you love books as much as I do, you know the joy of stepping into a cozy bookshop and finding just the right read. Kampala, with its vibrant culture and growing academic community, offers some wonderful local bookshops that cater to every reader’s needs. Whether you are a student hunting for textbooks, a parent looking for children’s stories, or an educator seeking teaching materials, these bookshops have something special for you. Let me take you on a tour of some of the best places to...</p>
          </span>
          <span>8 August 2026</span>
        </a>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/discover-the-role-of-academic-bookstores-in-kampala">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Discover the Role of Academic Bookstores in Kampala</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>When it comes to academic success, having the right resources at your fingertips makes all the difference. In Kampala, academic bookstores play a vital role in supporting learners at every level. From primary school students to university scholars, these bookstores are more than just shops - they are hubs of knowledge, inspiration, and community. Let’s explore how academic bookstores in Kampala contribute to education and why they deserve a special place in your learning journey. Why Academic...</p>
          </span>
          <span>8 August 2026</span>
        </a>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/top-tips-for-school-stationery-purchasing-tips-in-uganda">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Top Tips for School Stationery Purchasing Tips in Uganda</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>Getting ready for a new school term is always exciting. One of the most important tasks is gathering the right stationery. Having the right tools can make a big difference in how smoothly your studies go. Whether you are a student, a parent, or an educator, knowing how to choose the best school supplies is key. Let me share some practical tips to help you shop smart and get the most value when you buy school stationery in Uganda. Why Choosing the Right School Stationery Matters Starting the...</p>
          </span>
          <span>5 July 2026</span>
        </a>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/discover-the-top-bookshops-kampala-has-to-offer">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Discover the Top Bookshops Kampala Has to Offer</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>If you love books as much as I do, you know how important it is to find a great local bookshop. There is something special about browsing shelves filled with stories, knowledge, and inspiration. In Kampala, the vibrant heart of Uganda, bookshops are more than just stores - they are hubs of learning and community. Whether you are a student hunting for textbooks, a parent looking for children’s literature, or an educator seeking teaching resources, Kampala’s bookshops have something for...</p>
          </span>
          <span>3 July 2026</span>
        </a>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/why-academic-bookshops-in-kampala-stand-out">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Why Academic Bookshops in Kampala Stand Out</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>When it comes to finding the right academic resources, the experience can make all the difference. In Kampala, academic bookshops have carved out a special place for themselves by offering more than just books. They provide a welcoming environment where students, parents, and educators can find everything they need to support learning and growth. Let me take you through why these bookshops stand out and how they can be your best ally in academic success. The Unique Appeal of Academic...</p>
          </span>
          <span>3 July 2026</span>
        </a>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/find-quality-school-stationery-in-uganda-school-stationery-shopping-tips">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Find Quality School Stationery in Uganda: School Stationery Shopping Tips</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>Getting ready for a new school term is always exciting. One of the most important steps is gathering the right stationery. Having quality school supplies can make a big difference in how smoothly your studies go. Whether you are a student, a parent, or an educator, finding reliable and affordable stationery in Uganda is essential. I want to share some helpful tips and insights to make your school stationery shopping experience enjoyable and successful. Why Quality School Stationery Matters...</p>
          </span>
          <span>14 June 2026</span>
        </a>
        <a style={{ display: "grid", gridTemplateColumns: "minmax(0px, 1fr) auto", gap: "20px", borderTop: "2px solid var(--n)", padding: "24px 0px", textDecoration: "none" } as CSSProperties} href="/bookshop/post/winners-bookshop-is-now-online-and-here-to-stay">
          <span>
            <h2 style={{ fontSize: "clamp(21px, 2.6vw, 31px)" }}>Fresh Teacher’s Bookshop is now online and here to stay</h2>
            <p style={{ margin: "8px 0px 0px", maxWidth: "70ch" }}>Starting something new can be exciting and a bit challenging. Today, I want to share some great news that will make your academic life easier and more enjoyable. Fresh Teacher’s Bookshop has officially entered the online space, and we are here to stay. Our main focus is on class books, but we are ready to explore much more. Whether you are a student, a parent, or a school, we have something special for you. Let me take you through what this means and how it can help you. Why going online matters for...</p>
          </span>
          <span>12 June 2026</span>
        </a>
      </div>
    </section>
  );
}
