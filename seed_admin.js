/**
 * Simple seed script to create a root member (sponsor) to start the tree.
 * Run with: node seeds/seed_admin.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Member = require('../models/member');
const bcrypt = require('bcrypt');
const shortid = require('shortid');

const SALT = parseInt(process.env.SALT_ROUNDS||'10', 10);
const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/mlm_binary_tree';

async function run(){
  await mongoose.connect(MONGO, {useNewUrlParser:true, useUnifiedTopology:true});
  const exists = await Member.findOne({ member_code: 'ROOT' });
  if(exists){ console.log('ROOT exists'); process.exit(0); }
  const hashed = await bcrypt.hash('rootpass', SALT);
  const m = new Member({
    member_code: 'ROOT',
    name: 'Root Sponsor',
    email: 'root@example.com',
    mobile: '0000000000',
    password: hashed,
    sponsor_code: null
  });
  await m.save();
  console.log('ROOT created. member_code=ROOT password=rootpass');
  process.exit(0);
}
run().catch(e=>{ console.error(e); process.exit(1); });
