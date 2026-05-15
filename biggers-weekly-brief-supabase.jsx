import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

// ── DATE HELPERS ──────────────────────────────────────────────────────────────
const getWeekBounds = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { monday, sunday };
};

const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const THIS_WEEK = (() => {
  const b = getWeekBounds(new Date());
  return { monday: b.monday, sunday: b.sunday, label: `${fmt(b.monday)} – ${fmt(b.sunday)}` };
})();

const PRIOR_YEAR_WEEK = (() => {
  const py = new Date();
  py.setDate(py.getDate() - 364); // 52 weeks back keeps Mon-Sun alignment
  const b = getWeekBounds(py);
  return { monday: b.monday, sunday: b.sunday, label: `${fmt(b.monday)} – ${fmt(b.sunday)}` };
})();

const WEEK_KEY = () => {
  const now = new Date();
  const jan1 = new Date(now.getFullYear(), 0, 1);
  const week = Math.ceil(((now - jan1) / 86400000 + jan1.getDay() + 1) / 7);
  return `${now.getFullYear()}-W${String(week).padStart(2, "0")}`;
};

// Generate last N week keys for the selector
const getPastWeekKeys = (n) => {
  const keys = [];
  const now = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i * 7);
    const jan1 = new Date(d.getFullYear(), 0, 1);
    const week = Math.ceil(((d - jan1) / 86400000 + jan1.getDay() + 1) / 7);
    const key = `${d.getFullYear()}-W${String(week).padStart(2, "0")}`;
    const bounds = getWeekBounds(d);
    keys.push({ key, label: `${fmt(bounds.monday)} – ${fmt(bounds.sunday)}` });
  }
  return keys;
};

const isFirstMonday = () => { const d = new Date(); return d.getDay() === 1 && d.getDate() <= 7; };

// ── MANAGERS ──────────────────────────────────────────────────────────────────
const CEO_PIN = "9999";
const MANAGERS = {
  tamara: { pin: "1001", label: "Tamara Thomas",     role: "GM, Market Street",          color: "#1a4a2e" },
  quinn:  { pin: "1002", label: "Quinn Miller",      role: "GM, Carolina Beach Road",    color: "#1a2e5c" },
  mason:  { pin: "1003", label: "Mason G.",           role: "Bar Manager",                color: "#5c2d0e" },
  emily:  { pin: "1004", label: "Emily Bailey",      role: "Kitchen Operations Manager", color: "#4a1a3a" },
  kate:   { pin: "1005", label: "Kate Wade",         role: "Delivery Manager",           color: "#1a3a4a" },
  ashley: { pin: "1006", label: "Ashley Massengill", role: "Marketing & CX Manager",     color: "#3a2800" },
};

// ── UNIVERSAL LEADERSHIP QUESTIONS ───────────────────────────────────────────
const LEADERSHIP = [
  {
    id: "team_coaching",
    label: "Who needed direct coaching this week and what specifically did you address?",
    type: "textarea",
    good: "Jordan was walking past customers who looked lost. I pulled her aside after the shift, described exactly what I saw, and we role-played the correct approach twice. She executed it correctly the next morning.",
    bad: "I talked to a couple team members about customer service."
  },
  {
    id: "team_ready",
    label: "Who is ready to take on more responsibility and what are you doing about it this week?",
    type: "textarea",
    good: "Marcus has run the opening checklist without prompting for three weeks. I am putting him in charge of the Saturday morning huddle starting this week to build his floor leadership.",
    bad: "A few people seem ready for more. Will figure out next steps."
  },
  {
    id: "standard_slip",
    label: "Where did the standard slip this week and how did you address it in the moment?",
    type: "textarea",
    good: "The east wall display was picked over and not restocked until 2pm Saturday. I coached the hospitality lead on floor monitoring cadence and added a display check to the hourly walk.",
    bad: "Things were mostly good. A couple small moments where things got messy."
  },
  {
    id: "self_development",
    label: "What did you learn this week that made you better at this job?",
    type: "textarea",
    good: "I realized I was stepping in to solve problems before giving my team a chance. This week I held back on two situations and both resolved without me. I need to do that more consistently.",
    bad: "I learned a lot this week about managing the team."
  },
  {
    id: "customer_intelligence",
    label: "What did you learn from a customer this week that you would not have known without paying close attention?",
    type: "textarea",
    good: "A regular mentioned she switched from Saturdays to Thursdays because weekends got too crowded to shop comfortably. She is probably not alone. That is a weekday traffic signal worth acting on.",
    bad: "Customers seemed happy this week overall."
  },
  {
    id: "least_confident",
    label: "What decision did you make this week that you are least confident about?",
    type: "textarea",
    good: "I sent Tyler home early because traffic was slow. We got a rush at 4pm and the remaining team was stretched. I should have waited until 3:30 to make that call.",
    bad: "Not sure about a few small things but nothing major."
  },
  {
    id: "obstacle",
    label: "What is the biggest unresolved problem heading into next week?",
    type: "textarea",
    good: "Two open shifts on Saturday with no qualified covers identified yet. If not resolved by Wednesday the floor will be understaffed on our highest volume day.",
    bad: "Just the usual stuff. Nothing too serious."
  },
  {
    id: "obstacle_followup",
    label: "Does this obstacle need a decision or resource from ownership to move forward?",
    type: "select",
    options: ["No, I can resolve it", "Yes, needs CEO input"]
  },
  {
    id: "escalation",
    label: "What do you need from ownership this week to move forward on anything?",
    type: "textarea",
    hint: "If nothing, write 'none'",
    good: "I need a decision on whether to approve Saturday overtime or pull from the CB team. I cannot resolve the staffing gap without one of those two options being approved.",
    bad: "Nothing right now."
  },
];

// ── QUESTIONS BY MANAGER ──────────────────────────────────────────────────────
const QUESTIONS = {

  tamara: {
    kpis: [
      { id: "ly_sales",      label: `Sales — ${PRIOR_YEAR_WEEK.label}`,           type: "number", placeholder: "Clover → Reports → Sales Summary. Set date range to the dates above. e.g. 11400" },
      { id: "ly_labor_pct",  label: `Labor % — ${PRIOR_YEAR_WEEK.label}`,         type: "number", placeholder: "Homebase → Reports → Labor vs Sales. Set same date range. e.g. 10.8" },
      { id: "ly_txn_count",  label: `Transaction Count — ${PRIOR_YEAR_WEEK.label}`,type: "number", placeholder: "Clover → Reports → Transactions. Set date range. e.g. 312" },
      { id: "ly_avg_basket", label: `Avg Basket Size — ${PRIOR_YEAR_WEEK.label}`,  type: "number", placeholder: "Clover → Reports → Sales Summary. Divide total sales by transaction count. e.g. 36.50" },
      { id: "ly_top_cat",    label: `Top Selling Category — ${PRIOR_YEAR_WEEK.label}`, type: "text", placeholder: "Clover → Reports → Categories. e.g. Produce" },
    ],
    narrative: [
      {
        id: "week_outlook",
        label: "Based on last year's numbers, what do you expect this week and what will you do differently to improve on it?",
        type: "textarea",
        good: "Last year this week we did $11,400 with labor at 10.8%. Blueberries drove it. We have the same product coming in Tuesday. I am front-loading the blueberry display on the east wall and briefing the team Monday morning to talk them up actively. My target is $12,500.",
        bad: "Last year was a pretty good week so we will try to match it."
      },
      {
        id: "floor_focus",
        label: "What is the one thing about the floor this week that will most directly affect your number?",
        type: "textarea",
        good: "Saturday register coverage. We have a vendor market running simultaneously and need all four lanes staffed by 9am or we get line backup that drives people out before they finish shopping.",
        bad: "Just need the team focused and doing a good job."
      },
      {
        id: "basket_strategy",
        label: "What is your specific plan this week to increase average basket size?",
        type: "textarea",
        good: "Stone fruit and tomatoes are both peaking. I am setting up a caprese bundle display with both plus mozzarella from the cooler. Team is briefed to mention it during floor engagement. Target is to move average basket from $36 to $40.",
        bad: "We will try to upsell where we can."
      },
      {
        id: "priorities",
        label: "Top 3 priorities this week. Each must be specific, owned by someone, and have a clear completion point.",
        type: "textarea",
        good: "1. Tamara: Confirm Saturday staffing by Wednesday EOD. 2. Noelle: East wall display reset daily by 11am and checked at 2pm. 3. Tamara: One-on-one with Marcus Tuesday to begin shift leadership development.",
        bad: "1. Keep floor running well. 2. Work on staffing. 3. Train team."
      },
    ],
    leadership: LEADERSHIP,
  },

  quinn: {
    kpis: [
      { id: "ly_sales",      label: `Sales — ${PRIOR_YEAR_WEEK.label}`,                    type: "number", placeholder: "Clover → Reports → Sales Summary. Set date range to dates above. e.g. 6800" },
      { id: "ly_labor_pct",  label: `Labor % excluding Maya — ${PRIOR_YEAR_WEEK.label}`,   type: "number", placeholder: "Homebase → Reports → Labor vs Sales. Set same dates. Subtract Maya's hours manually. e.g. 13.2" },
      { id: "ly_maya_hours", label: `Maya's Hours — ${PRIOR_YEAR_WEEK.label}`,             type: "number", placeholder: "Homebase → Reports → Employee Hours. Filter by Maya's name. e.g. 16" },
      { id: "ly_txn_count",  label: `Transaction Count — ${PRIOR_YEAR_WEEK.label}`,        type: "number", placeholder: "Clover → Reports → Transactions. Set date range. e.g. 198" },
      { id: "ly_avg_basket", label: `Avg Basket Size — ${PRIOR_YEAR_WEEK.label}`,          type: "number", placeholder: "Clover total sales divided by transaction count. e.g. 34.00" },
      { id: "ly_top_cat",    label: `Top Selling Category — ${PRIOR_YEAR_WEEK.label}`,     type: "text",   placeholder: "Clover → Reports → Categories. e.g. Plants" },
      { id: "maintenance",   label: "Open maintenance or facility issues this week?",       type: "textarea", placeholder: "Describe each issue and how long it has been open. Write 'none' if clear." },
    ],
    narrative: [
      {
        id: "week_outlook",
        label: "Based on last year's numbers, what do you expect this week and what will you do differently to improve on it?",
        type: "textarea",
        good: "Last year CB did $6,800 this week driven by spring plant sales. Same hanging basket inventory arrives Tuesday. I am setting up the outdoor plant area by Wednesday open and briefing the team on the top five varieties so they can answer care questions confidently. My target is $7,400.",
        bad: "Last year was decent. Hopefully we can match it."
      },
      {
        id: "andrew_lane",
        label: "What did Andrew handle at CB this week and was there any overlap or confusion with your lane?",
        type: "textarea",
        good: "Andrew directed the plant layout on Tuesday which is his lane. No overlap. He flagged a drainage issue in the plant area which I added to the maintenance log and will follow up on Thursday.",
        bad: "Andrew was around and we worked together on some things."
      },
      {
        id: "floor_focus",
        label: "What is the one thing about the floor this week that will most directly affect your number?",
        type: "textarea",
        good: "The outdoor plant area needs to be fully merchandised and staffed with someone who knows the product by Saturday open. If it is not ready we lose weekend plant buyers to a competitor who has their displays set.",
        bad: "Need everyone to do their jobs and stay focused on customers."
      },
      {
        id: "priorities",
        label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.",
        type: "textarea",
        good: "1. Quinn: Plant area fully set by Wednesday 9am. 2. Preston: Restock hanging baskets daily by 8am Saturday and Sunday. 3. Quinn: Resolve drainage issue with Andrew by Thursday EOD.",
        bad: "1. Plants. 2. Staffing. 3. Customer service."
      },
    ],
    leadership: LEADERSHIP,
  },

  mason: {
    kpis: [
      { id: "ly_bar_sales",   label: `Bar Sales — ${PRIOR_YEAR_WEEK.label}`,         type: "number", placeholder: "Clover → Reports → Sales Summary. Filter by Bar category. Set date range to dates above. e.g. 2900" },
      { id: "ly_labor_pct",   label: `Bar Labor % — ${PRIOR_YEAR_WEEK.label}`,       type: "number", placeholder: "Homebase → Reports → Labor vs Sales. Filter bar staff only. Set same dates. e.g. 21" },
      { id: "ly_events",      label: `Events or Music Nights Run — ${PRIOR_YEAR_WEEK.label}`, type: "number", placeholder: "How many paid or scheduled events ran that week. e.g. 2" },
      { id: "ly_top_seller",  label: `Top Selling Item — ${PRIOR_YEAR_WEEK.label}`,  type: "text",   placeholder: "Clover → Reports → Items. Filter bar category. e.g. Local IPA" },
      { id: "ly_bev_cost_pct",label: `Beverage Cost % — ${PRIOR_YEAR_WEEK.label}`,  type: "number", placeholder: "Add up that week's bar invoices. Divide by bar sales. Multiply by 100. e.g. 24" },
    ],
    narrative: [
      {
        id: "week_outlook",
        label: "Based on last year's numbers, what do you expect this week and what will you do differently to improve on it?",
        type: "textarea",
        good: "Last year this week we did $2,900 with two music nights. Same schedule this year. I am promoting Thursday Run Club on Instagram by Wednesday and putting a drink special on the board Friday open to capture early traffic. Target is $3,400.",
        bad: "Should be similar to last year. We will see how it goes."
      },
      {
        id: "market_cross_traffic",
        label: "Are bar customers shopping the market floor? What are you doing this week to drive that connection?",
        type: "textarea",
        good: "I estimate 30 to 40 percent of Saturday bar customers had market bags. I started having staff mention the stone fruit display to people sitting at the bar. Two people got up and shopped after the mention. I am making that a standing floor prompt this week.",
        bad: "Some bar customers also shop. Hard to track exactly."
      },
      {
        id: "revenue_per_event",
        label: "Break down last week's sales by event night. Which performed best and why?",
        type: "textarea",
        good: "Friday $1,100. Saturday $1,800. Saturday was stronger because the band drew a crowd by 3pm instead of 5pm. Earlier arrivals stay longer and spend more. Friday's band did not promote on their own social which hurt early traffic. I am adding social promotion as a requirement for future bookings.",
        bad: "Both nights were decent. Saturday was better."
      },
      {
        id: "priorities",
        label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.",
        type: "textarea",
        good: "1. Mason: Thursday band promotion posted by Tuesday noon. 2. Mason: Build large group seating protocol and brief staff by Wednesday. 3. Mason: Pull beverage cost report by Friday for CEO review.",
        bad: "1. Promote events. 2. Keep bar running well. 3. Watch costs."
      },
    ],
    leadership: LEADERSHIP,
  },

  emily: {
    kpis: [
      { id: "ly_kitchen_sales", label: `Kitchen Sales — ${PRIOR_YEAR_WEEK.label}`,      type: "number", placeholder: "Clover → Reports → Sales Summary. Filter Kitchen category. Set date range to dates above. e.g. 3800" },
      { id: "ly_labor_pct",     label: `Kitchen Labor % — ${PRIOR_YEAR_WEEK.label}`,    type: "number", placeholder: "Homebase → Reports → Labor vs Sales. Filter kitchen staff. Set same dates. e.g. 27" },
      { id: "ly_sysco",         label: `Sysco Invoice Total — ${PRIOR_YEAR_WEEK.label}`,type: "number", placeholder: "Log in to Sysco.com → Order History. Find invoices from that week. Add them up. e.g. 1640" },
      { id: "ly_usfoods",       label: `US Foods Invoice Total — ${PRIOR_YEAR_WEEK.label}`,type: "number", placeholder: "Log in to USFoods.com → My Orders → Order History. Find invoices from that week. Add them up. e.g. 580" },
      { id: "ly_food_cost_pct", label: `Food Cost % — ${PRIOR_YEAR_WEEK.label}`,        type: "number", placeholder: "Add Sysco + US Foods invoice totals. Divide by kitchen sales. Multiply by 100. Or pull from Meez if available. e.g. 31" },
      { id: "ly_top_seller",    label: `Top Selling Item — ${PRIOR_YEAR_WEEK.label}`,   type: "text",   placeholder: "Clover → Reports → Items. Filter kitchen category. e.g. Chicken Salad" },
    ],
    narrative: [
      {
        id: "week_outlook",
        label: "Based on last year's numbers, what do you expect this week and what will you do differently to improve on it?",
        type: "textarea",
        good: "Last year this week we did $3,800 with food cost at 31%. Chicken salad was the top seller because it was peak summer. Same product is available now. I am increasing batch size by 20% and adding a grab-and-go version to capture lunch traffic. Target is $4,200 with food cost under 30%.",
        bad: "Should be a similar week. Will try to do a little better."
      },
      {
        id: "market_floor_connection",
        label: "Is the kitchen menu this week built around what is peaking on the market floor? What specifically connects the two?",
        type: "textarea",
        good: "Tomatoes and basil are both peaking on the floor. I added a bruschetta special at the window and a caprese grab-and-go. Both use the same product Tamara is trying to move this week. We coordinated on Tuesday morning.",
        bad: "We try to use seasonal ingredients when we can."
      },
      {
        id: "waste_spoilage",
        label: "What was thrown out this week, what caused it, and what will you do differently?",
        type: "textarea",
        good: "About $80 in corn chowder that did not sell through. I over-produced Monday assuming weekend demand would carry it. It did not. I am cutting the Monday batch by half and making a second smaller batch Thursday instead.",
        bad: "A little waste but not too bad."
      },
      {
        id: "priorities",
        label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.",
        type: "textarea",
        good: "1. Emily: Increase chicken salad batch by 20% by Tuesday open. 2. Emily: Pull Meez food cost report by Thursday and flag anything over 32%. 3. Emily: Coordinate with Tamara by Monday noon on what produce is peaking for this week's window special.",
        bad: "1. Keep kitchen running. 2. Watch food costs. 3. Make good food."
      },
    ],
    leadership: LEADERSHIP,
  },

  kate: {
    kpis: [
      { id: "ly_orders",     label: `Total Orders — ${PRIOR_YEAR_WEEK.label}`,          type: "number", placeholder: "Shopify → Analytics → Reports → Sales by date. Set date range to dates above. Total order count. e.g. 19" },
      { id: "ly_total_sales",label: `Total Delivery Sales — ${PRIOR_YEAR_WEEK.label}`,  type: "number", placeholder: "Same Shopify report. Total sales column. e.g. 1650" },
      { id: "ly_avg_order",  label: `Avg Order Value — ${PRIOR_YEAR_WEEK.label}`,       type: "number", placeholder: "Total sales divided by total orders. Or Shopify → Analytics → Dashboard shows this directly. e.g. 86.84" },
      { id: "ly_fulfill",    label: `Fulfillment Rate % — ${PRIOR_YEAR_WEEK.label}`,    type: "number", placeholder: "Orders completed with no substitutions or missing items divided by total orders, times 100. Pull from your order records. e.g. 88" },
      { id: "ly_top_1",      label: `Top Selling Item — ${PRIOR_YEAR_WEEK.label}`,      type: "text",   placeholder: "Shopify → Analytics → Reports → Sales by product. Set date range. Top item by units sold. e.g. Strawberries" },
      { id: "ly_top_2",      label: `2nd Top Selling Item — ${PRIOR_YEAR_WEEK.label}`,  type: "text",   placeholder: "Same report, second item. e.g. Blueberries" },
      { id: "ly_email1_open",label: `Email 1 Open Rate % — ${PRIOR_YEAR_WEEK.label}`,   type: "number", placeholder: "Shopify Email → Campaigns. Find the first email sent that week. Click it. Open rate is shown in the campaign summary. e.g. 31" },
      { id: "ly_email1_ctr", label: `Email 1 CTR % — ${PRIOR_YEAR_WEEK.label}`,         type: "number", placeholder: "Same campaign summary screen. CTR = clicked divided by delivered, shown as a percentage. e.g. 4.8" },
      { id: "ly_email2_open",label: `Email 2 Open Rate % — ${PRIOR_YEAR_WEEK.label}`,   type: "number", placeholder: "Shopify Email → Campaigns. Find the second email sent that week. Open rate in the campaign summary. e.g. 28" },
      { id: "ly_email2_ctr", label: `Email 2 CTR % — ${PRIOR_YEAR_WEEK.label}`,         type: "number", placeholder: "Same campaign summary screen. CTR percentage. e.g. 3.9" },
      { id: "ly_cb_cogs",    label: `Est. CB Inventory Cost Used — ${PRIOR_YEAR_WEEK.label}`, type: "number", placeholder: "Estimate based on average unit cost of items pulled from CB that week. e.g. 580" },
    ],
    narrative: [
      {
        id: "week_outlook",
        label: "Based on last year's numbers, what do you expect this week and what will you do differently based on what you know now?",
        type: "textarea",
        good: "Last year this week we did 19 orders at $86.84 average. Strawberries were the top seller and we have the same product available now. Last year I did not lead the email with a specific bundle. This week I am opening with a strawberry and kitchen item bundle and sending Email 1 on Wednesday at 10am instead of Thursday. Target is 24 orders at $90 average.",
        bad: "Should be a decent week. Will try to beat last year."
      },
      {
        id: "email1_plan",
        label: "Email 1 this week: What is the subject line, the hook, the send day and time, and what response are you expecting?",
        type: "textarea",
        good: "Subject: 'These won't last the week.' Hook is the strawberry peak. Body leads with the berry bundle, includes one kitchen item, one clear order button. Sending Wednesday at 10am. Expecting 30%+ open rate based on last week's subject line performance. Ashley reviewed copy Monday.",
        bad: "Sending an email Wednesday about the new products."
      },
      {
        id: "email2_plan",
        label: "Email 2 this week: What is the subject line, the hook, the send day and time, and what response are you expecting?",
        type: "textarea",
        good: "Subject: 'Last call for weekend delivery.' Reminder send Friday at 8am for customers who did not open Wednesday's email. Shorter body, same offer, urgency hook. Expecting 20%+ open rate from the non-openers segment.",
        bad: "Sending a follow up email Friday."
      },
      {
        id: "box_experience",
        label: "What did you put in boxes this week to deepen the customer relationship, and what response did you get?",
        type: "textarea",
        good: "Included a printed farmer card about the strawberry grower we source from. Two customers replied to the delivery email specifically mentioning the card. One said it was the reason she ordered again. Testing a seasonal recipe card next week.",
        bad: "Just the regular order this week. Will think about adding something next week."
      },
      {
        id: "box_idea",
        label: "What is one new idea for the box experience you want to test in the next two weeks?",
        type: "textarea",
        good: "A handwritten note for customers who have ordered three or more times with a piece of free produce included. Low cost, high personal impact. Builds the kind of loyalty that drives word of mouth. Want to start with our top 5 most frequent customers.",
        bad: "Maybe a flyer or something."
      },
      {
        id: "retention_action",
        label: "What did you do this week to bring back a customer who had not ordered recently?",
        type: "textarea",
        good: "Identified 4 customers who ordered in March but not since. Sent a personal note through Shopify referencing what they ordered and letting them know their favorite strawberries are back. Two ordered within 48 hours.",
        bad: "Sent the regular email which goes to everyone on the list."
      },
      {
        id: "fulfillment_issues",
        label: "Were any orders incomplete or substituted this week? What caused it and how will you prevent it?",
        type: "textarea",
        good: "Two orders had substitutions on heirloom tomatoes because we ran out by Friday noon. I did not flag the inventory risk to Tamara early enough. Next week I am checking stock levels Wednesday and Thursday before orders close.",
        bad: "Had a couple small issues but handled them."
      },
      {
        id: "priorities",
        label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.",
        type: "textarea",
        good: "1. Kate: Email 1 copy to Ashley by Monday 3pm for review. Final approved by Tuesday noon. 2. Kate: Check inventory availability with Tamara Wednesday noon before orders close. 3. Kate: Write and insert farmer cards into all boxes by Thursday pack time.",
        bad: "1. Get orders out. 2. Send emails. 3. Check inventory."
      },
    ],
    leadership: [
      {
        id: "ashley_collab",
        label: "What specifically did you and Ashley work on together this week for delivery email content?",
        type: "textarea",
        good: "Ashley drafted the subject line and body based on my product brief. I reviewed Tuesday and flagged that the call to action was buried. She moved it to the second paragraph. Final version is cleaner and more direct than last week's.",
        bad: "We talked about the email and are working on it together."
      },
      ...LEADERSHIP,
    ],
    monthly: [
      {
        id: "cohort_first_time",
        label: "First-Time Buyers This Month",
        type: "number",
        placeholder: "Shopify → Customers → Export customer list. Filter: first order date = this month. Count them. e.g. 8"
      },
      {
        id: "cohort_loyalists",
        label: "Active Loyalists This Month (2+ orders in last 90 days)",
        type: "number",
        placeholder: "Shopify → Customers → Filter by order count 2 or more, last order within 90 days. Count them. e.g. 34"
      },
      {
        id: "cohort_occasional",
        label: "Occasional Users This Month (1 order in last 90 days, prior history exists)",
        type: "number",
        placeholder: "Shopify → Customers → Filter: 1 order in last 90 days AND total orders more than 1. Count them. e.g. 19"
      },
      {
        id: "cohort_lapsed",
        label: "Lapsed Customers This Month (last order 90+ days ago)",
        type: "number",
        placeholder: "Shopify → Customers → Filter: last order date older than 90 days. Count them. Flag anyone over 120 days. e.g. 12"
      },
      {
        id: "cohort_action",
        label: "What action are you taking this month on each customer bucket?",
        type: "textarea",
        good: "First-time: Follow-up email within 2 weeks with a seasonal product hook. Loyalists: Nothing, they are healthy. Occasional: Email tied to a product they ordered before when it comes back in season. Lapsed: One personal reach-out referencing their order history. No response after 2 weeks, move to general newsletter list.",
        bad: "Will send emails to people who have not ordered in a while."
      },
      {
        id: "list_growth",
        label: "Net email list change this month (new subscribers minus unsubscribes)",
        type: "number",
        placeholder: "Shopify Email → Subscribers. Compare this month's total to last month's total. e.g. +14"
      },
    ],
  },

  ashley: {
    kpis: [
      { id: "ly_ig_reach",    label: `Instagram Reach — ${PRIOR_YEAR_WEEK.label}`,         type: "number", placeholder: "Instagram app → Profile → Professional Dashboard → Accounts Reached. Set date range using the calendar icon. Use the dates above. e.g. 3800" },
      { id: "ly_ig_engage",   label: `Instagram Engagement Rate % — ${PRIOR_YEAR_WEEK.label}`, type: "number", placeholder: "Professional Dashboard → Engagement. Total interactions divided by reach, times 100. e.g. 3.2" },
      { id: "ly_ig_follows",  label: `Follower Change — ${PRIOR_YEAR_WEEK.label}`,         type: "number", placeholder: "Professional Dashboard → Total Followers. Compare start and end of that week. e.g. +28" },
      { id: "ly_profile_visits",label:`Profile Visits — ${PRIOR_YEAR_WEEK.label}`,         type: "number", placeholder: "Professional Dashboard → Accounts Reached → Profile Visits. Same date range. e.g. 210" },
      { id: "ly_story_reach", label: `Story Reach — ${PRIOR_YEAR_WEEK.label}`,             type: "number", placeholder: "Professional Dashboard → Content → Stories tab. Sum reach across all stories that week. e.g. 880" },
      { id: "ly_posts",       label: `Posts Published — ${PRIOR_YEAR_WEEK.label}`,         type: "number", placeholder: "Count from your content calendar or Instagram profile grid. e.g. 4" },
      { id: "ly_video_ratio", label: `Video vs Still Ratio — ${PRIOR_YEAR_WEEK.label}`,    type: "text",   placeholder: "e.g. 2 video / 2 still" },
      { id: "ly_email_open",  label: `Newsletter Open Rate % — ${PRIOR_YEAR_WEEK.label}`,  type: "number", placeholder: "AWeber → Reports → Broadcasts. Find the newsletter sent that week. Open rate is shown in the campaign row. e.g. 26" },
      { id: "ly_email_ctr",   label: `Newsletter CTR % — ${PRIOR_YEAR_WEEK.label}`,        type: "number", placeholder: "Same campaign row in AWeber. CTR = unique clicks divided by emails delivered, shown as a percentage. e.g. 3.8" },
      { id: "ly_list_size",   label: `Email List Size — ${PRIOR_YEAR_WEEK.label}`,         type: "number", placeholder: "AWeber → Subscribers tab. Total active subscribers as of that date. e.g. 1840" },
    ],
    narrative: [
      {
        id: "week_outlook",
        label: "Based on last year's performance, what is your content plan this week and what will you do differently to improve on it?",
        type: "textarea",
        good: "Last year this week we did 3,800 reach with 2 video and 2 still posts. Engagement was 3.2%. Still posts underperformed. This week I am going 4 video 1 still. I am also posting the strawberry harvest video Tuesday at 7am instead of noon because our analytics show morning posts get 40% more weekday reach.",
        bad: "Will try to post more this week and improve engagement."
      },
      {
        id: "content_outcome",
        label: "What content went out last week and what evidence do you have that it moved a customer toward a visit, an order, or a return?",
        type: "textarea",
        good: "The Tuesday strawberry Reel got 6,200 reach. Wednesday Shopify delivery orders spiked 30% compared to the prior Wednesday. The connection is not proven but the timing is not a coincidence. Testing the same format with blueberries this week to see if it repeats.",
        bad: "Posts got good engagement. People seem to be responding well."
      },
      {
        id: "content_killed",
        label: "What did you decide not to post this week and why?",
        type: "textarea",
        good: "Had a caption drafted for the pottery display that used the word 'curated.' Caught it on review. Rewrote it to be specific about the handmade origin and selection size. The second version is a better post and sounds like us.",
        bad: "Everything I planned went out this week."
      },
      {
        id: "five_test",
        label: "Run the weakest piece of content from last week through the five-test check. Which test did it fail and why?",
        type: "textarea",
        hint: "Five tests: Useful? Specific? Consistent with who we are? Obvious value? Moves customer toward a deeper relationship with Biggers?",
        good: "The Monday hours post failed the specificity test. It told people we were open but gave no reason to come in that specific day. A better version would have led with what was arriving that morning and used the hours as supporting detail, not the headline.",
        bad: "Most content passed the tests. Maybe one post could have been more specific."
      },
      {
        id: "list_growth_action",
        label: "What did you do this week to grow the owned email list and how many new subscribers resulted?",
        type: "textarea",
        good: "Added a sign-up prompt to the Instagram bio link and mentioned the newsletter in two Stories. Gained 22 new subscribers versus 8 last week. The Stories mention is clearly driving it. Testing a dedicated sign-up Story once per week going forward.",
        bad: "The list grows as people sign up. Did not do anything specific this week."
      },
      {
        id: "priorities",
        label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.",
        type: "textarea",
        good: "1. Ashley: Strawberry harvest Reel filmed and edited by Tuesday 6am for 7am post. 2. Ashley: Delivery email copy to Kate by Monday 3pm. 3. Ashley: Review AWeber list growth report by Friday and identify top referral source.",
        bad: "1. Post more video. 2. Work on the email. 3. Improve engagement."
      },
    ],
    leadership: LEADERSHIP,
  },
};

// ── STORAGE ───────────────────────────────────────────────────────────────────
async function saveSub(id, data) {
  try {
    await supabase.from("submissions").upsert({
      manager_id: id,
      week_key: WEEK_KEY(),
      data: { ...data, ts: new Date().toISOString(), week: WEEK_KEY(), id },
    }, { onConflict: "manager_id,week_key" });
  } catch (e) { console.error(e); }
}
async function getSub(id, week) {
  try {
    const { data } = await supabase
      .from("submissions")
      .select("data")
      .eq("manager_id", id)
      .eq("week_key", week)
      .maybeSingle();
    return data ? data.data : null;
  } catch { return null; }
}
async function getAllForWeek(weekKey) {
  const out = {};
  for (const id of Object.keys(MANAGERS)) out[id] = await getSub(id, weekKey);
  return out;
}
async function getPriorFlags(id) {
  const items = []; const now = new Date();
  for (let w = 1; w <= 4; w++) {
    const d = new Date(now); d.setDate(d.getDate() - w * 7);
    const jan1 = new Date(d.getFullYear(), 0, 1);
    const wk = Math.ceil(((d - jan1) / 86400000 + jan1.getDay() + 1) / 7);
    const wkStr = `${d.getFullYear()}-W${String(wk).padStart(2, "0")}`;
    const sub = await getSub(id, wkStr);
    if (sub?.obstacle_followup === "Yes, needs CEO input" && sub?.obstacle)
      items.push({ text: sub.obstacle, week: wkStr, weeksAgo: w });
  }
  return items;
}

// ── STYLES ────────────────────────────────────────────────────────────────────
const S = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;700&family=IBM+Plex+Mono:wght@400;500&family=Source+Sans+3:wght@400;600;700&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#ffffff;
  --surface:#f7f6f3;
  --border:#d0ccc4;
  --border-strong:#999490;
  --ink:#111111;
  --ink2:#2a2a2a;
  --ink3:#444444;
  --ink4:#777777;
  --accent:#1b4d0e;
  --accent-hover:#256614;
  --accent-light:#eaf3e4;
  --warn:#b01e1e;
  --warn-light:#fdf1f1;
  --gold:#7a5800;
  --gold-light:#fdf7e3;
  --blue:#1a3570;
  --blue-light:#edf2fc;
}
body{background:var(--bg);color:var(--ink);font-family:'Source Sans 3',sans-serif;font-size:16px;line-height:1.55}
.page{min-height:100vh;display:flex;flex-direction:column}

.hdr{background:#111111;padding:0 28px;display:flex;align-items:stretch;justify-content:space-between;min-height:56px}
.hdr-brand{display:flex;align-items:center;gap:12px}
.hdr-mark{width:34px;height:34px;background:var(--accent);border-radius:3px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.hdr-mark span{color:#fff;font-family:'Playfair Display',serif;font-size:17px;font-weight:700}
.hdr-title{color:#ffffff;font-family:'Playfair Display',serif;font-size:17px;font-weight:700}
.hdr-sub{color:#888888;font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;margin-top:1px}
.hdr-r{display:flex;align-items:center}
.hdr-week{color:#666666;font-family:'IBM Plex Mono',monospace;font-size:10px}

.screen{flex:1;display:flex;justify-content:center;padding:36px 20px 60px;align-items:flex-start}
.screen-center{align-items:center}
.wrap{width:100%;max-width:600px}
.wrap-wide{width:100%;max-width:1000px}

.login-card{background:#fff;border:2px solid var(--border);border-radius:6px;padding:40px;box-shadow:0 4px 20px rgba(0,0,0,.07)}
.login-eyebrow{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:var(--ink4);margin-bottom:8px}
.login-h1{font-family:'Playfair Display',serif;font-size:30px;font-weight:700;color:var(--ink);margin-bottom:6px;line-height:1.15}
.login-sub{font-size:14px;color:var(--ink3);margin-bottom:28px;line-height:1.55}

.field{margin-bottom:20px}
.field-label{display:block;font-size:14px;font-weight:700;color:var(--ink2);margin-bottom:6px}
.field select,.field input,.field textarea{
  width:100%;padding:11px 13px;
  border:2px solid var(--border);
  background:#ffffff;color:var(--ink);
  font-family:'Source Sans 3',sans-serif;font-size:15px;
  border-radius:4px;outline:none;appearance:none;
  transition:border-color .15s,box-shadow .15s;line-height:1.5
}
.field select:focus,.field input:focus,.field textarea:focus{
  border-color:var(--accent);box-shadow:0 0 0 3px rgba(27,77,14,.1)
}
.field textarea{resize:vertical;min-height:88px}
.field input[type=password]{font-family:'IBM Plex Mono',monospace;letter-spacing:.25em;font-size:20px}
.field-hint{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--ink4);margin-top:5px;line-height:1.45;background:var(--surface);padding:8px 10px;border-radius:3px;border-left:3px solid var(--border-strong)}

.ex-toggle{background:none;border:none;cursor:pointer;font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4);text-transform:uppercase;letter-spacing:.08em;padding:5px 0;display:flex;align-items:center;gap:5px;margin-top:5px;transition:color .15s}
.ex-toggle:hover{color:var(--accent)}
.ex-box{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:14px 16px;margin-top:6px}
.ex-row{display:flex;gap:10px;margin-bottom:10px}
.ex-row:last-child{margin-bottom:0}
.ex-badge{flex-shrink:0;font-family:'IBM Plex Mono',monospace;font-size:9px;font-weight:500;text-transform:uppercase;letter-spacing:.06em;padding:3px 8px;border-radius:3px;margin-top:1px;height:fit-content}
.ex-good{background:#ceebc3;color:#1a4a0e}
.ex-bad{background:#fdd8d8;color:#8a1a1a}
.ex-text{font-size:13px;color:var(--ink3);line-height:1.55;font-style:italic}

.btn{display:block;width:100%;padding:13px 20px;background:var(--accent);color:#fff;border:none;cursor:pointer;font-family:'Source Sans 3',sans-serif;font-size:15px;font-weight:700;letter-spacing:.02em;border-radius:4px;transition:background .15s;text-align:center}
.btn:hover{background:var(--accent-hover)}
.btn-ghost{background:transparent;color:var(--accent);border:2px solid var(--accent)}
.btn-ghost:hover{background:var(--accent-light)}
.btn-sm{width:auto;padding:8px 18px;font-size:13px}
.btn-row{display:flex;gap:12px}
.btn-row .btn{flex:1}
.logout-hdr{background:transparent;border:1px solid #555;color:#aaa;padding:6px 13px;font-size:10px;font-family:'IBM Plex Mono',monospace;cursor:pointer;border-radius:3px;text-transform:uppercase;letter-spacing:.06em;transition:all .15s}
.logout-hdr:hover{border-color:#fff;color:#fff}
.logout-form{background:transparent;border:1px solid var(--border-strong);color:var(--ink3);padding:6px 13px;font-size:10px;font-family:'IBM Plex Mono',monospace;cursor:pointer;border-radius:3px;text-transform:uppercase;letter-spacing:.06em;transition:all .15s}
.logout-form:hover{border-color:var(--ink);color:var(--ink)}

.err{background:#fff0f0;border:2px solid #f0b0b0;color:var(--warn);padding:12px 16px;font-size:14px;border-radius:4px;margin-bottom:18px;font-weight:600}

.bench-banner{background:var(--surface);border:2px solid var(--border);border-left:5px solid var(--accent);border-radius:4px;padding:14px 18px;margin-bottom:24px}
.bench-title{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:var(--accent);font-weight:500;margin-bottom:4px}
.bench-dates{font-size:15px;font-weight:700;color:var(--ink)}
.bench-desc{font-size:13px;color:var(--ink3);margin-top:3px}

.oi-banner{background:var(--gold-light);border:2px solid #d4aa00;border-left:5px solid var(--gold);padding:16px 18px;border-radius:4px;margin-bottom:24px}
.oi-title{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--gold);font-weight:500;margin-bottom:12px}
.oi-item{background:#fff;border:1px solid #e0cf80;padding:11px 14px;margin-bottom:8px;border-radius:4px}
.oi-item:last-child{margin-bottom:0}
.oi-text{font-size:14px;color:var(--ink);font-weight:600;margin-bottom:3px}
.oi-meta{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--gold)}
.oi-note{font-size:13px;color:var(--gold);margin-top:10px;font-weight:600}

.form-hdr{background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:18px 22px;margin-bottom:28px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.form-name{font-family:'Playfair Display',serif;font-size:22px;font-weight:700;color:var(--ink);margin-bottom:2px}
.form-role-text{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4)}
.role-pill{display:inline-block;padding:4px 12px;border-radius:20px;font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:500;text-transform:uppercase;letter-spacing:.07em;color:#fff;margin-bottom:6px}

.step-bar{display:flex;margin-bottom:28px;border:1px solid var(--border);border-radius:4px;overflow:hidden}
.step-item{flex:1;padding:10px 6px;text-align:center;font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink4);background:var(--surface);border-right:1px solid var(--border);transition:all .2s;cursor:default;line-height:1.3}
.step-item:last-child{border-right:none}
.step-item.active{color:#fff;background:var(--accent);font-weight:500}
.step-item.done{color:var(--accent);background:var(--accent-light);cursor:pointer}

.sec{margin-bottom:32px}
.sec-head{display:flex;align-items:center;gap:10px;margin-bottom:18px;padding-bottom:12px;border-bottom:2px solid var(--border)}
.sec-num{width:26px;height:26px;border-radius:50%;background:var(--ink);color:#fff;font-family:'IBM Plex Mono',monospace;font-size:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.sec-title{font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:500;text-transform:uppercase;letter-spacing:.14em;color:var(--ink2)}
.sec-desc{font-size:13px;color:var(--ink4);margin-top:2px}

.monthly-banner{background:var(--blue-light);border:2px solid #7aabe0;border-left:5px solid var(--blue);padding:14px 18px;border-radius:4px;margin-bottom:20px}
.monthly-title{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--blue);font-weight:500;margin-bottom:4px}
.monthly-desc{font-size:13px;color:var(--blue)}

.conf-grid{display:flex;gap:10px;margin-bottom:8px}
.conf-btn{flex:1;padding:13px;border:2px solid var(--border);background:#fff;cursor:pointer;font-family:'IBM Plex Mono',monospace;font-size:20px;font-weight:500;border-radius:4px;transition:all .15s;color:var(--ink3);text-align:center}
.conf-btn:hover{border-color:var(--accent);color:var(--accent)}
.conf-btn.sel{background:var(--accent);color:#fff;border-color:var(--accent)}
.conf-labels{display:flex;justify-content:space-between}
.conf-lbl{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4)}

.done-card{background:#f0f9ea;border:2px solid #6ab84a;border-radius:6px;padding:40px;text-align:center}
.done-icon{font-size:44px;margin-bottom:12px}
.done-h{font-family:'Playfair Display',serif;font-size:26px;font-weight:700;color:var(--accent);margin-bottom:8px}
.done-p{font-size:15px;color:var(--ink3);margin-bottom:24px;line-height:1.55}

.dash-top{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:14px}
.dash-h{font-family:'Playfair Display',serif;font-size:24px;font-weight:700;color:var(--ink)}
.dash-sub{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4);margin-top:3px}
.dash-tabs{display:flex;border-bottom:2px solid var(--border);margin-bottom:24px}
.tab{padding:10px 20px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-family:'IBM Plex Mono',monospace;cursor:pointer;border:none;background:transparent;color:var(--ink4);border-bottom:3px solid transparent;transition:all .15s;margin-bottom:-2px}
.tab.on{color:var(--accent);border-bottom-color:var(--accent)}

.week-selector{display:flex;align-items:center;gap:10px;margin-bottom:24px;padding:12px 16px;background:var(--surface);border:1px solid var(--border);border-radius:4px}
.week-selector-label{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--ink4);white-space:nowrap}
.week-selector select{flex:1;padding:7px 10px;border:1px solid var(--border);background:#fff;color:var(--ink);font-family:'IBM Plex Mono',monospace;font-size:11px;border-radius:3px;outline:none;cursor:pointer}
.week-selector select:focus{border-color:var(--accent)}

.status-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px;margin-bottom:20px}
.status-card{border:2px solid var(--border);border-radius:4px;padding:12px 14px;background:var(--surface)}
.status-card.ok{border-color:#5cb840;background:#f2faea}
.status-card.missing{border-color:#e08080;background:var(--warn-light)}
.status-name{font-size:14px;font-weight:700;color:var(--ink);margin-bottom:2px}
.status-role{font-family:'IBM Plex Mono',monospace;font-size:9px;color:var(--ink4);margin-bottom:8px}
.badge{font-family:'IBM Plex Mono',monospace;font-size:9px;font-weight:500;text-transform:uppercase;letter-spacing:.06em;padding:3px 8px;border-radius:3px;display:inline-block}
.badge-g{background:#ceebc3;color:#1a4a0e}
.badge-r{background:#fdd8d8;color:#8a1a1a}
.badge-a{background:var(--gold-light);color:var(--gold)}

.mgr-card{background:#fff;border:2px solid var(--border);border-radius:6px;margin-bottom:18px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.04)}
.mgr-head{padding:16px 22px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.mgr-head-name{font-family:'Playfair Display',serif;font-size:18px;font-weight:700;color:#fff;margin-bottom:2px}
.mgr-head-role{font-family:'IBM Plex Mono',monospace;font-size:10px;color:rgba(255,255,255,.65)}
.mgr-body{padding:22px}

.kpi-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:10px;margin-bottom:20px}
.kpi{background:var(--surface);border:1px solid var(--border);padding:12px 13px;border-radius:4px}
.kpi-lbl{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--ink4);margin-bottom:4px}
.kpi-val{font-family:'IBM Plex Mono',monospace;font-size:15px;font-weight:500;color:var(--ink)}

.r-block{margin-bottom:15px;padding-bottom:15px;border-bottom:1px solid var(--surface)}
.r-block:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
.r-lbl{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--ink4);margin-bottom:5px}
.r-text{font-size:14px;color:var(--ink2);line-height:1.65}

.flag{border-left:4px solid var(--gold);background:var(--gold-light);padding:12px 16px;margin-bottom:10px;border-radius:0 4px 4px 0}
.flag-warn{border-left-color:var(--warn);background:var(--warn-light)}
.flag-lbl{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--gold);margin-bottom:4px;font-weight:600}
.flag-warn .flag-lbl{color:var(--warn)}
.flag-text{font-size:14px;color:var(--ink);font-weight:600}

.sum-row{display:flex;align-items:center;gap:12px;padding:12px 16px;background:#fff;border:2px solid var(--border);margin-bottom:8px;border-radius:4px;flex-wrap:wrap}
.sum-mgr{font-size:14px;font-weight:700;color:var(--ink);min-width:90px}
.sum-issue{font-size:13px;color:var(--ink3);flex:1}

.prio-list{list-style:none}
.prio-list li{padding:7px 0;border-bottom:1px solid var(--surface);font-size:14px;color:var(--ink2);line-height:1.5;display:flex;gap:12px}
.prio-list li:last-child{border-bottom:none}
.prio-n{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4);min-width:16px;margin-top:3px}

.pips{display:inline-flex;gap:5px;align-items:center}
.pip{width:10px;height:10px;border-radius:50%;background:var(--border)}
.pip.on{background:var(--accent)}

.no-sub{padding:32px;text-align:center;color:var(--ink4);font-size:14px}
.empty{text-align:center;padding:48px 20px;color:var(--ink4);font-size:14px}
.submit-area{padding-top:22px;border-top:2px solid var(--border)}

.cohort-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}

@media(max-width:620px){
  .kpi-grid{grid-template-columns:1fr 1fr}
  .cohort-grid{grid-template-columns:1fr 1fr}
  .hdr{padding:0 16px}
  .login-card{padding:28px 20px}
  .conf-grid{gap:6px}
  .btn-row{flex-direction:column}
  .week-selector{flex-direction:column;align-items:flex-start}
  .dash-tabs{overflow-x:auto}
  .tab{padding:10px 14px;white-space:nowrap}
}
`;

// ── COMPONENTS ────────────────────────────────────────────────────────────────
function ExBox({ good, bad }) {
  const [open, setOpen] = useState(false);
  if (!good && !bad) return null;
  return (
    <div>
      <button className="ex-toggle" onClick={() => setOpen(o => !o)}>
        <span>{open ? "▲" : "▼"}</span>{open ? "Hide examples" : "Show good vs weak example"}
      </button>
      {open && (
        <div className="ex-box">
          {good && <div className="ex-row"><span className="ex-badge ex-good">Good</span><span className="ex-text">{good}</span></div>}
          {bad && <div className="ex-row"><span className="ex-badge ex-bad">Weak</span><span className="ex-text">{bad}</span></div>}
        </div>
      )}
    </div>
  );
}

function Field({ q, value, onChange }) {
  const v = value ?? "";
  return (
    <div className="field">
      <label className="field-label">{q.label}</label>
      {q.type === "select" && (
        <select value={v} onChange={e => onChange(q.id, e.target.value)}>
          <option value="">Select...</option>
          {q.options.map(o => <option key={o}>{o}</option>)}
        </select>
      )}
      {q.type === "textarea" && (
        <textarea value={v} onChange={e => onChange(q.id, e.target.value)} placeholder={q.placeholder || ""} />
      )}
      {(q.type === "number" || q.type === "text") && (
        <input type={q.type} value={v} onChange={e => onChange(q.id, e.target.value)} placeholder={q.placeholder || ""} />
      )}
      {q.hint && <div className="field-hint">{q.hint}</div>}
      <ExBox good={q.good} bad={q.bad} />
    </div>
  );
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────
function Login({ onLogin }) {
  const [who, setWho] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const go = () => {
    if (!who) { setErr("Select your name first."); return; }
    if (who === "ceo") { if (pin === CEO_PIN) { onLogin("ceo"); return; } setErr("Incorrect PIN."); return; }
    if (pin === MANAGERS[who].pin) { onLogin(who); return; }
    setErr("Incorrect PIN. Try again.");
  };
  return (
    <div className="screen screen-center"><div className="wrap">
      <div className="login-card">
        <div className="login-eyebrow">Biggers Market</div>
        <div className="login-h1">Weekly Manager Brief</div>
        <div className="login-sub">Select your name and enter your PIN. Fill this out every Monday morning using the prior year benchmark dates shown in each field as your reference point.</div>
        {err && <div className="err">{err}</div>}
        <div className="field">
          <label className="field-label">Your Name</label>
          <select value={who} onChange={e => { setWho(e.target.value); setPin(""); setErr(""); }}>
            <option value="">Select your name...</option>
            {Object.entries(MANAGERS).map(([id, m]) => (
              <option key={id} value={id}>{m.label} — {m.role}</option>
            ))}
            <option value="ceo">Sven Wallin — CEO Dashboard</option>
          </select>
        </div>
        {who && (
          <div className="field">
            <label className="field-label">PIN</label>
            <input type="password" value={pin} maxLength={4} placeholder="····"
              onChange={e => setPin(e.target.value)}
              onKeyDown={e => e.key === "Enter" && go()} />
          </div>
        )}
        <button className="btn" onClick={go}>Continue →</button>
      </div>
    </div></div>
  );
}

// ── MANAGER FORM ──────────────────────────────────────────────────────────────
function ManagerForm({ id, onLogout }) {
  const mgr = MANAGERS[id];
  const qs = QUESTIONS[id];
  const steps = ["Benchmark", "Performance", "Leadership", "Confidence"];
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [conf, setConf] = useState(null);
  const [openItems, setOI] = useState([]);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const showMonthly = qs.monthly && isFirstMonday();

  useEffect(() => {
    (async () => {
      const ex = await getSub(id, WEEK_KEY());
      if (ex) { setDone(true); setLoading(false); return; }
      const items = await getPriorFlags(id);
      setOI(items); setLoading(false);
    })();
  }, [id]);

  const set = (k, v) => setAnswers(p => ({ ...p, [k]: v }));
  const submit = async () => { await saveSub(id, { ...answers, confidence: conf }); setDone(true); };

  if (loading) return <div className="screen screen-center"><div className="wrap"><p style={{ color: "var(--ink4)" }}>Loading...</p></div></div>;

  if (done) return (
    <div className="screen screen-center"><div className="wrap">
      <div className="done-card">
        <div className="done-icon">✓</div>
        <div className="done-h">Brief Submitted</div>
        <div className="done-p">Your brief for {WEEK_KEY()} is recorded.<br />Check your Google Calendar for next Monday's reminder.</div>
        <button className="btn btn-ghost btn-sm" onClick={onLogout}>Done</button>
      </div>
    </div></div>
  );

  return (
    <div className="screen"><div className="wrap">
      <div className="form-hdr">
        <div>
          <div className="form-name">{mgr.label}</div>
          <div className="form-role-text">{mgr.role} · Week of {THIS_WEEK.label}</div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span className="role-pill" style={{ background: mgr.color }}>{mgr.role.split(",")[0]}</span>
          <button className="logout-form" onClick={onLogout}>Sign out</button>
        </div>
      </div>

      {openItems.length > 0 && (
        <div className="oi-banner">
          <div className="oi-title">⚠ Open Items — Address These Before Submitting</div>
          {openItems.map((it, i) => (
            <div key={i} className="oi-item">
              <div className="oi-text">{it.text}</div>
              <div className="oi-meta">Flagged {it.weeksAgo} week{it.weeksAgo > 1 ? "s" : ""} ago · {it.week}</div>
            </div>
          ))}
          <div className="oi-note">Update the status of each issue in your obstacle field below.</div>
        </div>
      )}

      <div className="step-bar">
        {steps.map((s, i) => (
          <div key={i}
            className={`step-item ${i === step ? "active" : i < step ? "done" : ""}`}
            onClick={() => i < step && setStep(i)}>
            {i < step ? "✓ " : ""}{s}
          </div>
        ))}
      </div>

      {step === 0 && (
        <div>
          <div className="bench-banner">
            <div className="bench-title">Prior Year Benchmark Window</div>
            <div className="bench-dates">{PRIOR_YEAR_WEEK.label}</div>
            <div className="bench-desc">Pull all numbers below from this exact date range. Every field label shows you where to find it in your system.</div>
          </div>
          <div className="sec">
            <div className="sec-head">
              <div className="sec-num">1</div>
              <div>
                <div className="sec-title">Same Week Last Year — Benchmark Numbers</div>
                <div className="sec-desc">These give you and the CEO a clear target for the week ahead. Pull before filling out.</div>
              </div>
            </div>
            {qs.kpis.map(q => <Field key={q.id} q={q} value={answers[q.id]} onChange={set} />)}
          </div>
          <button className="btn" onClick={() => setStep(1)}>Next: Performance & Plan →</button>
        </div>
      )}

      {step === 1 && (
        <div>
          <div className="sec">
            <div className="sec-head">
              <div className="sec-num">2</div>
              <div>
                <div className="sec-title">Performance & Plan</div>
                <div className="sec-desc">What you expect this week, what you will do about it, and where the risks are. Expand examples under each question.</div>
              </div>
            </div>
            {qs.narrative.map(q => <Field key={q.id} q={q} value={answers[q.id]} onChange={set} />)}
          </div>
          {showMonthly && qs.monthly && (
            <div className="sec">
              <div className="monthly-banner">
                <div className="monthly-title">First Monday of the Month — Customer Cohort Report</div>
                <div className="monthly-desc">Pull these from Shopify. This is how we track the health of the delivery customer base over time.</div>
              </div>
              {qs.monthly.map(q => <Field key={q.id} q={q} value={answers[q.id]} onChange={set} />)}
            </div>
          )}
          <div className="btn-row">
            <button className="btn btn-ghost" onClick={() => setStep(0)}>← Back</button>
            <button className="btn" onClick={() => setStep(2)}>Next: Leadership →</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <div className="sec">
            <div className="sec-head">
              <div className="sec-num">3</div>
              <div>
                <div className="sec-title">Leadership & People</div>
                <div className="sec-desc">These questions separate managers from operators. Be specific and honest.</div>
              </div>
            </div>
            {qs.leadership.map(q => <Field key={q.id} q={q} value={answers[q.id]} onChange={set} />)}
          </div>
          <div className="btn-row">
            <button className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
            <button className="btn" onClick={() => setStep(3)}>Next: Confidence →</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <div className="sec">
            <div className="sec-head">
              <div className="sec-num">4</div>
              <div>
                <div className="sec-title">Confidence This Week</div>
                <div className="sec-desc">How confident are you in your plan? This is not a performance grade. It tells the CEO where you may need support.</div>
              </div>
            </div>
            <div className="conf-grid">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} className={`conf-btn${conf === n ? " sel" : ""}`} onClick={() => setConf(n)}>{n}</button>
              ))}
            </div>
            <div className="conf-labels">
              <span className="conf-lbl">Not confident</span>
              <span className="conf-lbl">Very confident</span>
            </div>
          </div>
          <div className="submit-area">
            <div className="btn-row">
              <button className="btn btn-ghost" onClick={() => setStep(2)}>← Back</button>
              <button className="btn" onClick={submit}>Submit Brief ✓</button>
            </div>
          </div>
        </div>
      )}
    </div></div>
  );
}

// ── CEO DASHBOARD ─────────────────────────────────────────────────────────────
function Dashboard({ onLogout }) {
  const WEEK_OPTIONS = getPastWeekKeys(12);
  const [tab, setTab] = useState("overview");
  const [subs, setSubs] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedWeek, setSelectedWeek] = useState(WEEK_OPTIONS[0].key);
  const [selectedWeekLabel, setSelectedWeekLabel] = useState(WEEK_OPTIONS[0].label);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSubs = async (weekKey) => {
    setLoading(true);
    const data = await getAllForWeek(weekKey);
    setSubs(data);
    setLoading(false);
  };

  useEffect(() => { loadSubs(selectedWeek); }, [selectedWeek]);

  const handleWeekChange = (e) => {
    const opt = WEEK_OPTIONS.find(w => w.key === e.target.value);
    setSelectedWeek(opt.key);
    setSelectedWeekLabel(opt.label);
  };

  const handleDelete = async (id) => {
    setDeleting(true);
    const { error } = await supabase
      .from("submissions")
      .delete()
      .eq("manager_id", id)
      .eq("week_key", selectedWeek);
    if (!error) {
      setSubs(prev => { const next = { ...prev }; delete next[id]; return next; });
    }
    setDeleteTarget(null);
    setDeleting(false);
  };

  const submitted = Object.keys(MANAGERS).filter(id => subs[id]);
  const missing = Object.keys(MANAGERS).filter(id => !subs[id]);
  const allFlags = Object.entries(subs).filter(([, s]) => s?.obstacle_followup === "Yes, needs CEO input" && s?.obstacle).map(([id, s]) => ({ id, mgr: MANAGERS[id].label, issue: s.obstacle }));
  const allEsc = Object.entries(subs).filter(([, s]) => s?.escalation && s.escalation.toLowerCase() !== "none").map(([id, s]) => ({ id, mgr: MANAGERS[id].label, text: s.escalation }));

  function Pips({ val }) {
    if (!val) return <span style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: "var(--ink4)" }}>—</span>;
    return <div className="pips">{[1,2,3,4,5].map(n => <div key={n} className={`pip${n <= val ? " on" : ""}`} />)}<span style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: "var(--ink4)", marginLeft: 6 }}>{val}/5</span></div>;
  }

  function MgrCard({ id }) {
    const s = subs[id]; const m = MANAGERS[id];
    const priorities = (s?.priorities || "").split("\n").filter(Boolean);
    return (
      <div className="mgr-card">
        <div className="mgr-head" style={{ background: m.color }}>
          <div>
            <div className="mgr-head-name">{m.label}</div>
            <div className="mgr-head-role">{m.role}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {s && <Pips val={s.confidence} />}
            <span className={`badge ${s ? "badge-g" : "badge-r"}`}>{s ? "Submitted" : "Missing"}</span>
          </div>
        </div>
        {!s ? (
          <div className="no-sub">No brief submitted for {selectedWeek}. Follow up with {m.label.split(" ")[0]}.</div>
        ) : (
          <div className="mgr-body">
            <div className="kpi-grid">
              {[
                ["ly_sales","LY Sales","$"],["ly_bar_sales","LY Bar Sales","$"],["ly_kitchen_sales","LY Kitchen Sales","$"],
                ["ly_orders","LY Orders",""],["ly_labor_pct","LY Labor %","%"],
                ["ly_avg_basket","LY Avg Basket","$"],["ly_avg_order","LY Avg Order","$"],
                ["ly_food_cost_pct","LY Food Cost %","%"],["ly_bev_cost_pct","LY Bev Cost %","%"],
                ["ly_ig_reach","LY IG Reach",""],["ly_email_open","LY Email Open","%"],
                ["ly_fulfill","LY Fulfillment %","%"],["ly_email1_open","Email 1 Open","%"],
                ["ly_email1_ctr","Email 1 CTR","%"],["ly_email2_open","Email 2 Open","%"],
                ["ly_email2_ctr","Email 2 CTR","%"],
              ].map(([key, lbl, prefix]) => s[key] != null && s[key] !== "" ? (
                <div key={key} className="kpi">
                  <div className="kpi-lbl">{lbl}</div>
                  <div className="kpi-val">{prefix === "$" ? `$${Number(s[key]).toLocaleString()}` : `${s[key]}${prefix}`}</div>
                </div>
              ) : null)}
            </div>

            {(s.cohort_first_time || s.cohort_loyalists) && (
              <div style={{ background: "var(--blue-light)", border: "1px solid #7aabe0", borderRadius: 4, padding: "14px 16px", marginBottom: 18 }}>
                <div className="r-lbl" style={{ color: "var(--blue)", marginBottom: 10 }}>Monthly Customer Cohort</div>
                <div className="cohort-grid">
                  {s.cohort_first_time && <div className="kpi"><div className="kpi-lbl">First-Time Buyers</div><div className="kpi-val">{s.cohort_first_time}</div></div>}
                  {s.cohort_loyalists && <div className="kpi"><div className="kpi-lbl">Active Loyalists</div><div className="kpi-val">{s.cohort_loyalists}</div></div>}
                  {s.cohort_occasional && <div className="kpi"><div className="kpi-lbl">Occasional</div><div className="kpi-val">{s.cohort_occasional}</div></div>}
                  {s.cohort_lapsed && <div className="kpi"><div className="kpi-lbl">Lapsed</div><div className="kpi-val" style={{ color: "var(--warn)" }}>{s.cohort_lapsed}</div></div>}
                </div>
                {s.cohort_action && <div style={{ marginTop: 10 }}><div className="r-lbl">Retention Actions</div><div className="r-text">{s.cohort_action}</div></div>}
              </div>
            )}

            {[
              ["week_outlook","Week Outlook and Target"],["floor_focus","Floor Focus"],
              ["basket_strategy","Basket Strategy"],["bar_performance","Bar Performance"],
              ["market_cross_traffic","Market Cross-Traffic"],
              ["market_floor_connection","Kitchen to Market Connection"],
              ["waste_spoilage","Waste and Spoilage"],["revenue_per_event","Revenue Per Event"],
              ["email1_plan","Email 1 Plan"],["email2_plan","Email 2 Plan"],
              ["box_experience","Box Experience This Week"],["box_idea","Box Experience Idea"],
              ["retention_action","Retention Action"],["fulfillment_issues","Fulfillment Issues"],
              ["content_outcome","Content to Business Outcome"],["content_killed","Content Killed and Why"],
              ["five_test","Five-Test Evaluation"],["list_growth_action","List Growth Action"],
              ["andrew_lane","Andrew Lane Update"],["ashley_collab","Ashley Collaboration"],
              ["team_coaching","Team Coaching"],["team_ready","Who Is Ready to Grow"],
              ["standard_slip","Standard Slip"],["self_development","Self Development"],
              ["customer_intelligence","Customer Intelligence"],["least_confident","Least Confident Decision"],
            ].map(([key, lbl]) => s[key] ? (
              <div key={key} className="r-block">
                <div className="r-lbl">{lbl}</div>
                <div className="r-text">{s[key]}</div>
              </div>
            ) : null)}

            {priorities.length > 0 && (
              <div className="r-block">
                <div className="r-lbl">Priorities This Week</div>
                <ul className="prio-list">{priorities.map((p, i) => <li key={i}><span className="prio-n">{i + 1}.</span><span>{p}</span></li>)}</ul>
              </div>
            )}

            {s.obstacle_followup === "Yes, needs CEO input" && s.obstacle && (
              <div className="flag"><div className="flag-lbl">Flagged for CEO Follow-Up</div><div className="flag-text">{s.obstacle}</div></div>
            )}
            {s.escalation && s.escalation.toLowerCase() !== "none" && (
              <div className="flag flag-warn"><div className="flag-lbl">Ownership Decision Required</div><div className="flag-text">{s.escalation}</div></div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (loading) return <div className="screen screen-center"><div className="wrap"><p style={{ color: "var(--ink4)" }}>Loading submissions...</p></div></div>;

  return (
    <div className="screen"><div className="wrap-wide">

      {/* ── DELETE CONFIRMATION MODAL ── */}
      {deleteTarget && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "#fff", borderRadius: 6, padding: 32, maxWidth: 400, width: "100%", boxShadow: "0 8px 32px rgba(0,0,0,0.2)" }}>
            <div style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--warn)", marginBottom: 10 }}>Confirm Deletion</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>Delete {MANAGERS[deleteTarget].label}'s submission?</div>
            <div style={{ fontSize: 13, color: "var(--ink4)", marginBottom: 24 }}>This cannot be undone. The manager will be able to resubmit for {selectedWeekLabel}.</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn" style={{ background: "var(--warn)", flex: 1 }} onClick={() => handleDelete(deleteTarget)} disabled={deleting}>
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="dash-top">
        <div>
          <div className="dash-h">Weekly Brief</div>
          <div className="dash-sub">{submitted.length} of {Object.keys(MANAGERS).length} submitted · CEO Dashboard</div>
        </div>
        <button className="logout-hdr" onClick={onLogout}>Sign out</button>
      </div>

      {/* ── WEEK SELECTOR ── */}
      <div className="week-selector">
        <span className="week-selector-label">Viewing week of</span>
        <select value={selectedWeek} onChange={handleWeekChange}>
          {WEEK_OPTIONS.map((w, i) => (
            <option key={w.key} value={w.key}>{w.label}{i === 0 ? " (current)" : ""}</option>
          ))}
        </select>
      </div>

      <div className="dash-tabs">
        {[["overview","Overview"],["flags","Flags & Escalations"],["managers","All Managers"],["manage","Manage"]].map(([k, l]) => (
          <button key={k} className={`tab${tab === k ? " on" : ""}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "overview" && (
        <div>
          <div className="sec">
            <div className="sec-head"><div className="sec-num" style={{ background: "var(--accent)" }}>✓</div><div><div className="sec-title">Submission Status — {selectedWeekLabel}</div></div></div>
            <div className="status-grid">
              {Object.entries(MANAGERS).map(([id, m]) => (
                <div key={id} className={`status-card ${subs[id] ? "ok" : "missing"}`}>
                  <div className="status-name">{m.label.split(" ")[0]}</div>
                  <div className="status-role">{m.role}</div>
                  <span className={`badge ${subs[id] ? "badge-g" : "badge-r"}`}>{subs[id] ? "Submitted" : "Missing"}</span>
                </div>
              ))}
            </div>
            {missing.length > 0 && (
              <div className="err" style={{ marginTop: 0 }}>Missing: {missing.map(id => MANAGERS[id].label).join(", ")}</div>
            )}
          </div>

          {allFlags.length > 0 && (
            <div className="sec">
              <div className="sec-head"><div className="sec-num" style={{ background: "var(--gold)" }}>!</div><div><div className="sec-title">Flagged for CEO Follow-Up</div></div></div>
              {allFlags.map((f, i) => (
                <div key={i} className="sum-row">
                  <div className="sum-mgr">{f.mgr.split(" ")[0]}</div>
                  <div className="sum-issue">{f.issue.slice(0, 140)}{f.issue.length > 140 ? "..." : ""}</div>
                  <span className="badge badge-a">Follow-up</span>
                </div>
              ))}
            </div>
          )}

          {allEsc.length > 0 && (
            <div className="sec">
              <div className="sec-head"><div className="sec-num" style={{ background: "var(--warn)" }}>↑</div><div><div className="sec-title">Ownership Decisions Required</div></div></div>
              {allEsc.map((e, i) => (
                <div key={i} className="sum-row">
                  <div className="sum-mgr">{e.mgr.split(" ")[0]}</div>
                  <div className="sum-issue">{e.text.slice(0, 140)}{e.text.length > 140 ? "..." : ""}</div>
                  <span className="badge badge-r">Decision</span>
                </div>
              ))}
            </div>
          )}

          {allFlags.length === 0 && allEsc.length === 0 && <div className="empty">No flags or escalations this week.</div>}
        </div>
      )}

      {tab === "flags" && (
        <div>
          <div className="sec">
            <div className="sec-head"><div className="sec-num" style={{ background: "var(--gold)" }}>!</div><div><div className="sec-title">CEO Follow-Up Items</div></div></div>
            {allFlags.length === 0 ? <div className="empty">No items flagged this week.</div> : allFlags.map((f, i) => (
              <div key={i} className="mgr-card">
                <div className="mgr-head" style={{ background: MANAGERS[f.id].color }}>
                  <div><div className="mgr-head-name">{f.mgr}</div><div className="mgr-head-role">{MANAGERS[f.id].role}</div></div>
                  <span className="badge badge-a">Follow-Up</span>
                </div>
                <div className="mgr-body"><div className="r-text" style={{ fontWeight: 600 }}>{f.issue}</div></div>
              </div>
            ))}
          </div>
          <div className="sec">
            <div className="sec-head"><div className="sec-num" style={{ background: "var(--warn)" }}>↑</div><div><div className="sec-title">Ownership Decisions Required</div></div></div>
            {allEsc.length === 0 ? <div className="empty">No ownership decisions this week.</div> : allEsc.map((e, i) => (
              <div key={i} className="mgr-card">
                <div className="mgr-head" style={{ background: MANAGERS[e.id].color }}>
                  <div><div className="mgr-head-name">{e.mgr}</div><div className="mgr-head-role">{MANAGERS[e.id].role}</div></div>
                  <span className="badge badge-r">Decision</span>
                </div>
                <div className="mgr-body"><div className="r-text" style={{ fontWeight: 600 }}>{e.text}</div></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "managers" && (
        <div>{Object.keys(MANAGERS).map(id => <MgrCard key={id} id={id} />)}</div>
      )}

      {tab === "manage" && (
        <div>
          <div className="sec">
            <div className="sec-head">
              <div className="sec-num" style={{ background: "var(--warn)" }}>✕</div>
              <div>
                <div className="sec-title">Manage Submissions</div>
                <div className="sec-desc">Delete a submission to allow a manager to resubmit. Deletion is permanent and cannot be undone.</div>
              </div>
            </div>
            {submitted.length === 0 && <div className="empty">No submissions for {selectedWeekLabel}.</div>}
            {submitted.map(id => (
              <div key={id} className="sum-row" style={{ justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--ink)" }}>{MANAGERS[id].label}</div>
                  <div style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 10, color: "var(--ink4)", marginTop: 2 }}>{MANAGERS[id].role}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className="badge badge-g">Submitted</span>
                  <button
                    onClick={() => setDeleteTarget(id)}
                    style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".06em", padding: "5px 12px", border: "1px solid var(--warn)", background: "var(--warn-light)", color: "var(--warn)", borderRadius: 3, cursor: "pointer" }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div></div>
  );
}

// ── APP ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  return (
    <div className="page">
      <style>{S}</style>
      <div className="hdr">
        <div className="hdr-brand">
          <div className="hdr-mark"><span>B</span></div>
          <div>
            <div className="hdr-title">Biggers Market</div>
            <div className="hdr-sub">Weekly Manager Brief</div>
          </div>
        </div>
        <div className="hdr-r"><div className="hdr-week">{THIS_WEEK.label}</div></div>
      </div>
      {!user && <Login onLogin={setUser} />}
      {user === "ceo" && <Dashboard onLogout={() => setUser(null)} />}
      {user && user !== "ceo" && <ManagerForm id={user} onLogout={() => setUser(null)} />}
    </div>
  );
}
