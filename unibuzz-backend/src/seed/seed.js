import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";

import User from "../models/User.js";
import Post from "../models/Post.js";
import Community from "../models/Community.js";
import Product from "../models/Product.js";
import Happening from "../models/Happening.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Comment from "../models/Comment.js";
import { isValidPassword } from "../utils/validators.js";

const isDestroy = process.argv.includes("--destroy");

const demoUsers = [
  { name: "Aditya Rana", username: "aditya_r", email: "aditya@unibuzz.dev" },
  { name: "Rahul Verma", username: "rahul_24", email: "rahul@unibuzz.dev" },
  { name: "Ananya Singh", username: "ananya_s", email: "ananya@unibuzz.dev" },
  { name: "Karan Mehta", username: "karan_m_11", email: "karan@unibuzz.dev" },
  { name: "Priya Nair", username: "priya_nair", email: "priya@unibuzz.dev" },
  { name: "Devansh Gupta", username: "devansh_g", email: "devansh@unibuzz.dev" },
  { name: "Simran Kaur", username: "simran_k", email: "simran@unibuzz.dev" },
  { name: "Rohit Sharma", username: "rohit_codes", email: "rohit@unibuzz.dev" },
];

const demoPassword = process.env.SEED_DEMO_PASSWORD;

async function seed() {
  await connectDB();

  if (isDestroy) {
    if (mongoose.connection.name !== "unibuzz_test" || process.env.ALLOW_DESTRUCTIVE_SEED !== "true") {
      throw new Error("Destructive seeding is restricted to the unibuzz_test database with ALLOW_DESTRUCTIVE_SEED=true");
    }
    await Promise.all([
      User.deleteMany(),
      Post.deleteMany(),
      Community.deleteMany(),
      Product.deleteMany(),
      Happening.deleteMany(),
      Conversation.deleteMany(),
      Message.deleteMany(),
      Comment.deleteMany(),
    ]);
    console.log("All UniBuzz collections cleared.");
    return mongoose.connection.close();
  }

  if (!isValidPassword(demoPassword)) {
    throw new Error("Set SEED_DEMO_PASSWORD to a password of at least 8 characters with a special character before seeding demo users");
  }

  console.log("Seeding UniBuzz demo data...");

  // --- Users ---
  const users = [];
  for (const u of demoUsers) {
    const existing = await User.findOne({ email: u.email });
    if (existing) {
      users.push(existing);
      continue;
    }
    const user = await User.create({
      ...u,
      password: demoPassword,
      avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name)}`,
      campus: "LPU, Punjab",
    });
    users.push(user);
  }
  const [aditya, rahul, ananya, karan, priya, devansh, simran, rohit] = users;
  console.log(`  users: ${users.length}`);

  // --- Communities ---
  const communityDefs = [
    { name: "Placement Prep", description: "Interview prep, mock tests and peer support for placements.", category: "Careers", creator: aditya, members: [aditya, rahul, ananya] },
    { name: "LPU Developers", description: "Developers across campus building, shipping and sharing projects.", category: "Tech", creator: karan, members: [karan, devansh] },
    { name: "Competitive Programming", description: "Daily problems, contest discussions and rating grinding.", category: "Tech", creator: rohit, members: [rohit] },
    { name: "Web Development", description: "Frontend, backend and full-stack builders helping each other out.", category: "Tech", creator: aditya, members: [aditya, simran] },
    { name: "Java Developers", description: "Java, Spring Boot and backend engineering discussions.", category: "Tech", creator: priya, members: [priya] },
    { name: "MERN Stack", description: "MongoDB, Express, React and Node — projects and roadmaps.", category: "Tech", creator: devansh, members: [devansh, aditya] },
    { name: "Campus Events", description: "Fests, workshops, hackathons and everything happening on campus.", category: "Campus", creator: aditya, members: [aditya, priya, karan] },
  ];

  const communities = [];
  for (const c of communityDefs) {
    const existing = await Community.findOne({ name: c.name });
    if (existing) {
      communities.push(existing);
      continue;
    }
    const community = await Community.create({
      name: c.name,
      description: c.description,
      category: c.category,
      creator: c.creator._id,
      members: c.members.map((m) => m._id),
      moderators: [c.creator._id],
    });
    communities.push(community);
  }
  console.log(`  communities: ${communities.length}`);

  // --- Posts ---
  const postDefs = [
    { author: rahul, company: "TCS", title: "TCS Ninja Interview Experience 2024", badge: "Full Time", postType: "Interview Experience", content: "Had my interview last week for the Ninja role. The process was smooth and recruiters were very friendly. OA had 2 coding questions and 1 aptitude.", tags: ["TCS", "Ninja", "InterviewExperience", "2024"] },
    { author: ananya, company: "Amazon", title: "Amazon SDE Intern OA Questions", badge: "Internship", postType: "OA Experience", content: "Got the OA today. 2 coding questions: 1) Array + Hashing 2) DP (Coin Change variant). Time limit was 90 mins.", tags: ["Amazon", "OA", "Internship", "SDE"] },
    { author: karan, company: "Microsoft", title: "Microsoft Interview Rounds Breakdown", badge: "Full Time", postType: "Interview Experience", content: "Sharing my recent experience for the SDE role. Round 1 was DSA focused (trees + graphs), Round 2 was a design discussion, and the final round was mostly behavioral with a bit of system design.", tags: ["Microsoft", "SDE", "InterviewExperience"] },
    { author: priya, company: "Infosys", title: "Infosys System Engineer — HR Questions", badge: "Full Time", postType: "General", content: "HR round was mostly about relocation flexibility, why Infosys, and a couple of situational questions. Kept it honest and confident — went well!", tags: ["Infosys", "HR", "SystemEngineer"] },
    { author: devansh, company: "Wipro", title: "Wipro Elite — Technical Interview Notes", badge: "Full Time", postType: "Interview Experience", content: "Technical round covered OOPs concepts, a SQL query problem, and a basic DSA question on linked lists. Interviewer was patient and gave hints when I was stuck.", tags: ["Wipro", "Elite", "Technical"] },
    { author: simran, company: "Accenture", title: "Accenture ASE — Placement Update", badge: "Full Time", postType: "Placement Update", content: "Got the offer letter today! Package details and full timeline shared in comments. Grateful to this community for all the prep material.", tags: ["Accenture", "ASE", "PlacementUpdate"] },
    { author: rohit, company: "Google", title: "Resume Advice Before Applying to Google STEP", badge: "Internship", postType: "General", content: "A few things that helped my resume get shortlisted: quantify impact in projects, keep it to one page, and lead with relevant coursework.", tags: ["Google", "ResumeAdvice", "STEP"] },
  ];

  const posts = [];
  for (const p of postDefs) {
    const existing = await Post.findOne({ title: p.title });
    if (existing) {
      posts.push(existing);
      continue;
    }
    const post = await Post.create({
      author: p.author._id,
      company: p.company,
      title: p.title,
      badge: p.badge,
      postType: p.postType,
      content: p.content,
      tags: p.tags,
      votes: users.slice(0, Math.floor(Math.random() * 6) + 1).map((u) => ({
        user: u._id,
        value: 1,
      })),
    });
    posts.push(post);
  }
  console.log(`  posts: ${posts.length}`);

  // --- Happenings ---
  const happeningDefs = [
    { title: "Deloitte is visiting LPU for placements", company: "Deloitte", category: "Placement" },
    { title: "Amazon campus drive registrations are open", company: "Amazon", category: "Hiring" },
    { title: "TCS Digital hiring extended deadline", company: "TCS", category: "Hiring" },
    { title: "Annual Tech Fest 'Ignite 2024' registrations open", company: "Campus", category: "Event" },
    { title: "Wipro pre-placement talk scheduled for Friday", company: "Wipro", category: "Placement" },
    { title: "Google STEP internship applications closing soon", company: "Google", category: "Hiring" },
  ];
  for (const h of happeningDefs) {
    await Happening.updateOne(
      { title: h.title },
      { $setOnInsert: { ...h, postedBy: aditya._id } },
      { upsert: true }
    );
  }
  console.log(`  happenings: ${happeningDefs.length}`);

  // --- Marketplace ---
  const productDefs = [
    { seller: aditya, title: "MacBook Air M1 (2020) 256GB", price: 45000, category: "Electronics", condition: "Like New", image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=400&q=80" },
    { seller: karan, title: "iPad Air 5th Gen 64GB Wi-Fi", price: 38000, category: "Electronics", condition: "Excellent", image: "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&q=80" },
    { seller: rohit, title: "DSA Cracking the Coding Interview (Book)", price: 500, category: "Books", condition: "Good", image: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&q=80" },
    { seller: devansh, title: "Study Table with Chair", price: 2200, category: "Furniture", condition: "Used", image: "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=400&q=80" },
    { seller: priya, title: "Hero Sprint Cycle", price: 3500, category: "Cycles", condition: "Good", image: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?w=400&q=80" },
    { seller: karan, title: "Mechanical Keyboard — RGB", price: 1800, category: "Accessories", condition: "Like New", image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400&q=80" },
  ];
  for (const p of productDefs) {
    const existing = await Product.findOne({ title: p.title });
    if (existing) continue;
    await Product.create({ ...p, seller: p.seller._id, campus: "LPU, Punjab" });
  }
  console.log(`  marketplace products: ${productDefs.length}`);

  // --- A sample DM thread with messages ---
  let dm = await Conversation.findOne({ type: "dm", participants: { $all: [aditya._id, ananya._id] } });
  if (!dm) {
    dm = await Conversation.create({ type: "dm", participants: [aditya._id, ananya._id] });
    const msgs = [
      { sender: ananya, text: "Hey! Saw your TCS post, congrats 🎉" },
      { sender: aditya, text: "Thank you! It was a long process but worth it." },
      { sender: ananya, text: "Any tips for the aptitude round?" },
      { sender: aditya, text: "Practice quant + logical daily, timing matters more than difficulty." },
      { sender: ananya, text: "Thanks, that really helped!" },
    ];
    let last;
    for (const m of msgs) {
      last = await Message.create({
        conversation: dm._id,
        sender: m.sender._id,
        text: m.text,
        readBy: [m.sender._id],
      });
    }
    dm.lastMessage = last._id;
    await dm.save();
  }
  console.log("  sample DM thread: 1 (5 messages)");

  console.log("\nSeed complete.");
  console.log("Demo users use the SEED_DEMO_PASSWORD value; no password was printed.");

  await mongoose.connection.close();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
