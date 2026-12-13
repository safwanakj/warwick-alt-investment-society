/* ============================================================================
   NEWSLETTER  |  data/newsletter.js
   ----------------------------------------------------------------------------
   Settings and the article list for the Newsletter page.
   ============================================================================ */

/* SUBSTACK
   Once the society has a Substack, put its address between the quote marks,
   e.g. "https://warwickalt.substack.com". The newest posts then appear on the
   Newsletter page automatically. Leave it as "" until then. */
window.WAIS_SUBSTACK_URL = "";


/* RESEARCH LIBRARY
   Every article in the library comes from this list.

   TO ADD AN ARTICLE:
     1. Export the article as a PDF and upload it into the articles folder.
        Use a short file name with no spaces, e.g. "private-credit-2027.pdf".
     2. Copy the example block below, paste it inside the square brackets,
        remove the two slashes at the start of each line, and fill it in.

     title    The article's title.
     author   Who wrote it. For two authors: "Name One and Name Two".
     date     "YYYY-MM-DD", the date it was published.
     topic    The asset class or theme, e.g. "Private equity", "Hedge funds",
              "Real estate". Spell each topic the same way every time: the
              filter buttons are made from these.
     summary  One or two sentences saying what the article covers.
     file     The PDF's file name, e.g. "articles/private-credit-2027.pdf".

   Newest articles are shown first, whatever order they are in here. */
window.WAIS_ARTICLES = [

  // {
  //   title: "Why private credit is eating the banks' lunch",
  //   author: "Name Surname",
  //   date: "2027-02-01",
  //   topic: "Private credit",
  //   summary: "How direct lenders took over a big slice of corporate lending, and what could go wrong.",
  //   file: "articles/private-credit-2027.pdf"
  // },

];
