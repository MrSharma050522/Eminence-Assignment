const express = require('express');
const User = require('../models/User');
const Task = require('../models/Task');
const { authenticate, authorize } = require('../middleware/auth');
const { getTeamMemberIds } = require('../services/taskAccess');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize('manager', 'team_lead'), async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === 'manager') {
      filter = { role: { $in: ['team_lead', 'employee', 'manager'] } };
    } else if (req.user.role === 'team_lead') {
      const teamIds = await getTeamMemberIds(req.user._id);
      filter = {
        $or: [{ _id: req.user._id }, { _id: { $in: teamIds } }],
      };
    }

    const users = await User.find(filter)
      .populate('teamLead', 'username email role')
      .sort({ role: 1, username: 1 });

    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch users', error: error.message });
  }
});

router.get('/team-leads', authorize('manager'), async (req, res) => {
  try {
    const teamLeads = await User.find({ role: 'team_lead' }).sort({ username: 1 });
    const result = await Promise.all(
      teamLeads.map(async (lead) => {
        const teamIds = await getTeamMemberIds(lead._id);
        const tasks = await Task.find({
          $or: [
            { assignedTo: lead._id },
            { assignedTo: { $in: teamIds } },
            { createdBy: lead._id },
          ],
        })
          .populate('createdBy', 'username email role')
          .populate('assignedTo', 'username email role')
          .sort({ updatedAt: -1 });

        const members = await User.find({ teamLead: lead._id }).select(
          'username email role'
        );

        return {
          teamLead: lead,
          members,
          tasks,
        };
      })
    );

    res.json({ teamLeads: result });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch team leads', error: error.message });
  }
});

router.get('/assignable', async (req, res) => {
  try {
    let users = [];

    if (req.user.role === 'manager') {
      users = await User.find().sort({ role: 1, username: 1 });
    } else if (req.user.role === 'team_lead') {
      const teamIds = await getTeamMemberIds(req.user._id);
      users = await User.find({
        $or: [{ _id: req.user._id }, { _id: { $in: teamIds } }],
      }).sort({ username: 1 });
    } else {
      users = [req.user];
    }

    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch assignable users', error: error.message });
  }
});

module.exports = router;
