const User = require('../models/User');

const getTeamMemberIds = async (teamLeadId) => {
  const members = await User.find({ teamLead: teamLeadId }).select('_id');
  return members.map((m) => m._id.toString());
};

const canAccessTask = async (user, task) => {
  const userId = user._id.toString();
  const assignedId = task.assignedTo._id
    ? task.assignedTo._id.toString()
    : task.assignedTo.toString();
  const createdId = task.createdBy._id
    ? task.createdBy._id.toString()
    : task.createdBy.toString();

  if (user.role === 'manager') {
    return true;
  }

  if (user.role === 'employee') {
    return assignedId === userId || createdId === userId;
  }

  if (user.role === 'team_lead') {
    if (assignedId === userId || createdId === userId) {
      return true;
    }
    const teamIds = await getTeamMemberIds(user._id);
    return teamIds.includes(assignedId) || teamIds.includes(createdId);
  }

  return false;
};

const canAssignTo = async (user, assigneeId) => {
  if (user.role === 'manager') {
    const assignee = await User.findById(assigneeId);
    return !!assignee;
  }

  if (user.role === 'team_lead') {
    if (assigneeId === user._id.toString()) {
      return true;
    }
    const teamIds = await getTeamMemberIds(user._id);
    return teamIds.includes(assigneeId);
  }

  if (user.role === 'employee') {
    return assigneeId === user._id.toString();
  }

  return false;
};

const buildTaskFilter = async (user) => {
  if (user.role === 'manager') {
    return {};
  }

  if (user.role === 'employee') {
    return {
      $or: [{ assignedTo: user._id }, { createdBy: user._id }],
    };
  }

  const teamIds = await getTeamMemberIds(user._id);
  const visibleUserIds = [user._id, ...teamIds];

  return {
    $or: [
      { assignedTo: { $in: visibleUserIds } },
      { createdBy: { $in: visibleUserIds } },
    ],
  };
};

module.exports = {
  canAccessTask,
  canAssignTo,
  buildTaskFilter,
  getTeamMemberIds,
};
