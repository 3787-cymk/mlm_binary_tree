const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const shortid = require('shortid');
const Member = require('../models/member');
const auth = require('../middleware/auth');

const SALT_ROUNDS = parseInt(process.env.SALT_ROUNDS || '10', 10);

/**
 * Helper: find first empty slot by traversing down the chosen side.
 * side = 'Left' or 'Right'
 * startCode = member_code to start traversal from
 */
async function findEmptySlot(startCode, side){
  let current = await Member.findOne({ member_code: startCode });
  if(!current) return null;
  if(side === 'Left'){
    if(!current.left_member) return current;
    return findEmptySlot(current.left_member, 'Left');
  } else {
    if(!current.right_member) return current;
    return findEmptySlot(current.right_member, 'Right');
  }
}

/**
 * Update counts upward from a node: increment left_count or right_count
 * depending on side, until root (sponsor_code null)
 */
async function updateCountsUpward(startMemberCode, side){
  let current = await Member.findOne({ member_code: startMemberCode });
  while(current){
    if(side === 'Left') current.left_count += 1;
    else current.right_count += 1;
    await current.save();
    if(!current.sponsor_code) break;
    current = await Member.findOne({ member_code: current.sponsor_code });
  }
}

/**
 * POST /api/members/join
 * Body: { name, email, mobile, sponsor_code, position: 'Left'|'Right', password? }
 */
router.post('/join', async (req, res) => {
  try{
    const { name, email, mobile, sponsor_code, position, password } = req.body;
    if(!name || !sponsor_code || !position) return res.status(400).json({ error: 'name, sponsor_code and position required' });

    const sponsor = await Member.findOne({ member_code: sponsor_code });
    if(!sponsor) return res.status(400).json({ error: 'Invalid Sponsor Code' });

    // Determine where to assign (spill logic)
    let assignParent = sponsor;
    if(position === 'Left'){
      if(sponsor.left_member) {
        assignParent = await findEmptySlot(sponsor.left_member, 'Left');
        if(!assignParent) return res.status(500).json({ error: 'Unable to find empty left slot' });
      }
    } else {
      if(sponsor.right_member){
        assignParent = await findEmptySlot(sponsor.right_member, 'Right');
        if(!assignParent) return res.status(500).json({ error: 'Unable to find empty right slot' });
      }
    }

    // Create member
    const member_code = shortid.generate();
    const plainPass = password ? password : (mobile ? mobile : Math.random().toString(36).slice(-8));
    const hashed = await bcrypt.hash(plainPass, SALT_ROUNDS);

    const newMember = new Member({
      member_code, name, email, mobile, password: hashed,
      sponsor_code: assignParent.member_code
    });
    await newMember.save();

    // Link in parent
    if(position === 'Left'){
      assignParent.left_member = newMember.member_code;
    } else {
      assignParent.right_member = newMember.member_code;
    }
    await assignParent.save();

    // Update counts upward from assignParent (including assignParent)
    await updateCountsUpward(assignParent.member_code, position);

    res.json({
      message: 'Member joined',
      member_code,
      password_plain: plainPass,
      sponsor_assigned: assignParent.member_code
    });

  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error', details: err.message });
  }
});

/**
 * GET /api/members/profile
 * protected: needs Authorization header with JWT
 */
router.get('/profile', auth, async (req, res) => {
  try{
    const m = await Member.findOne({ member_code: req.user.member_code }, '-_id -__v -password');
    if(!m) return res.status(404).json({ error: 'member not found' });
    res.json(m);
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

/**
 * GET /api/members/downline/:member_code
 * returns immediate left & right children and counts
 */
router.get('/downline/:member_code', auth, async (req, res) => {
  try{
    const { member_code } = req.params;
    const m = await Member.findOne({ member_code });
    if(!m) return res.status(404).json({ error: 'member not found' });

    const left = m.left_member ? await Member.findOne({ member_code: m.left_member }, '-_id -__v -password') : null;
    const right = m.right_member ? await Member.findOne({ member_code: m.right_member }, '-_id -__v -password') : null;

    res.json({
      member_code: m.member_code,
      left_count: m.left_count,
      right_count: m.right_count,
      left_child: left,
      right_child: right
    });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
