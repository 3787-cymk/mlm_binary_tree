const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Member = require('../models/member');

const JWT_SECRET = process.env.JWT_SECRET || 'secret';
const SALT_ROUNDS = parseInt(process.env.SALT_ROUNDS|| '10', 10);

// Login endpoint
router.post('/login', async (req, res) => {
  try{
    const { email, password } = req.body;
    if(!email || !password) return res.status(400).json({ error: 'email and password required' });

    const m = await Member.findOne({ email });
    if(!m) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, m.password);
    if(!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ member_code: m.member_code }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, member_code: m.member_code });
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'server error' });
  }
});

module.exports = router;
