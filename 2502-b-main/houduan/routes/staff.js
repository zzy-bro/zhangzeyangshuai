const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// 导入员工模型
const Staff = mongoose.model('Staff');

// 获取员工列表（支持搜索和分页）
router.get('/list', async (req, res) => {
  try {
    const { 
      keyword = '', 
      page = 1, 
      pageSize = 20,
      department = '',
      workStatus = ''
    } = req.query;

    // 构建查询条件
    const query = {};
    
    // 关键词搜索：姓名、工号、电话、邮箱
    if (keyword) {
      query.$or = [
        { name: { $regex: keyword, $options: 'i' } },
        { employeeId: { $regex: keyword, $options: 'i' } },
        { phone: { $regex: keyword, $options: 'i' } },
        { email: { $regex: keyword, $options: 'i' } }
      ];
    }

    // 部门筛选
    if (department) {
      query.department = department;
    }

    // 工作状态筛选
    if (workStatus) {
      query.workStatus = workStatus;
    }

    // 计算分页
    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);

    // 查询数据 - 只选择需要的字段，减少数据传输量
    const [staffs, total] = await Promise.all([
      Staff.find(query)
        .select('name employeeId phone email gender department position jobTitle workStatus birthday hireDate')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      Staff.countDocuments(query).exec()
    ]);

    res.json({
      success: true,
      data: {
        list: staffs,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        totalPages: Math.ceil(total / parseInt(pageSize))
      }
    });
  } catch (error) {
    console.error('获取员工列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取员工列表失败',
      error: error.message
    });
  }
});

// 获取所有部门列表（用于筛选）
router.get('/departments', async (req, res) => {
  try {
    const departments = await Staff.distinct('department', { department: { $ne: null, $ne: '' } });
    res.json({
      success: true,
      data: departments.filter(d => d).sort()
    });
  } catch (error) {
    console.error('获取部门列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取部门列表失败',
      error: error.message
    });
  }
});

// 获取单个员工详情
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: '无效的员工ID'
      });
    }

    const staff = await Staff.findById(id).lean();
    
    if (!staff) {
      return res.status(404).json({
        success: false,
        message: '员工不存在'
      });
    }

    res.json({
      success: true,
      data: staff
    });
  } catch (error) {
    console.error('获取员工详情失败:', error);
    res.status(500).json({
      success: false,
      message: '获取员工详情失败',
      error: error.message
    });
  }
});

// 创建新员工
router.post('/', async (req, res) => {
  try {
    const staffData = req.body;

    // 验证必填字段
    if (!staffData.name) {
      return res.status(400).json({
        success: false,
        message: '员工姓名是必填项'
      });
    }

    const newStaff = new Staff(staffData);
    await newStaff.save();

    res.status(201).json({
      success: true,
      message: '员工创建成功',
      data: newStaff
    });
  } catch (error) {
    console.error('创建员工失败:', error);
    
    // 处理重复工号错误
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: '员工编号已存在'
      });
    }

    res.status(500).json({
      success: false,
      message: '创建员工失败',
      error: error.message
    });
  }
});

// 更新员工信息
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: '无效的员工ID'
      });
    }

    // 处理日期字段
    if (updateData.birthday) {
      updateData.birthday = new Date(updateData.birthday);
    }
    if (updateData.hireDate) {
      updateData.hireDate = new Date(updateData.hireDate);
    }

    const updatedStaff = await Staff.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).lean();

    if (!updatedStaff) {
      return res.status(404).json({
        success: false,
        message: '员工不存在'
      });
    }

    res.json({
      success: true,
      message: '员工信息更新成功',
      data: updatedStaff
    });
  } catch (error) {
    console.error('更新员工信息失败:', error);
    
    // 处理重复工号错误
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: '员工编号已存在'
      });
    }

    res.status(500).json({
      success: false,
      message: '更新员工信息失败',
      error: error.message
    });
  }
});

// 删除员工
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: '无效的员工ID'
      });
    }

    const deletedStaff = await Staff.findByIdAndDelete(id);

    if (!deletedStaff) {
      return res.status(404).json({
        success: false,
        message: '员工不存在'
      });
    }

    res.json({
      success: true,
      message: '员工删除成功'
    });
  } catch (error) {
    console.error('删除员工失败:', error);
    res.status(500).json({
      success: false,
      message: '删除员工失败',
      error: error.message
    });
  }
});

module.exports = router;

