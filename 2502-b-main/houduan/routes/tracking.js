const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// 导入模型
const TrackingEvent = mongoose.model('TrackingEvent');

/**
 * 批量接收埋点事件
 * POST /api/tracking/events
 */
router.post('/events', async (req, res) => {
  try {
    const { events, deviceInfo } = req.body;
    
    if (!events || !Array.isArray(events) || events.length === 0) {
      return res.status(400).json({
        success: false,
        message: '事件数据格式错误'
      });
    }

    // 获取客户端IP和User-Agent
    const ip = req.ip || req.connection.remoteAddress || req.headers['x-forwarded-for'];
    const userAgent = req.headers['user-agent'] || '';

    // 批量插入事件数据
    const eventsToSave = events.map(event => ({
      type: event.type,
      eventName: event.eventName || event.pageName || 'unknown',
      pageName: event.pageName,
      userId: event.userId || 'anonymous',
      deviceInfo: deviceInfo || {},
      params: event.params || {},
      errorMessage: event.errorMessage,
      value: event.value,
      ip: ip,
      userAgent: userAgent,
      timestamp: event.timestamp ? new Date(event.timestamp) : new Date()
    }));

    await TrackingEvent.insertMany(eventsToSave);

    res.json({
      success: true,
      message: '埋点数据接收成功',
      count: eventsToSave.length
    });
  } catch (error) {
    console.error('埋点数据保存失败:', error);
    res.status(500).json({
      success: false,
      message: '埋点数据保存失败',
      error: error.message
    });
  }
});

/**
 * 获取统计数据
 * GET /api/tracking/stats
 * 查询参数：
 *   - startDate: 开始日期 (ISO格式)
 *   - endDate: 结束日期 (ISO格式)
 *   - type: 事件类型
 *   - groupBy: 分组方式 (hour, day, week, month)
 */
router.get('/stats', async (req, res) => {
  try {
    const { startDate, endDate, type, groupBy = 'day' } = req.query;
    
    const match = {};
    
    // 时间范围过滤
    if (startDate || endDate) {
      match.timestamp = {};
      if (startDate) match.timestamp.$gte = new Date(startDate);
      if (endDate) match.timestamp.$lte = new Date(endDate);
    }
    
    // 事件类型过滤
    if (type) {
      match.type = type;
    }

    // 根据分组方式设置时间格式
    let dateFormat;
    switch (groupBy) {
      case 'hour':
        dateFormat = { $dateToString: { format: '%Y-%m-%d %H:00', date: '$timestamp' } };
        break;
      case 'week':
        dateFormat = { $dateToString: { format: '%Y-W%V', date: '$timestamp' } };
        break;
      case 'month':
        dateFormat = { $dateToString: { format: '%Y-%m', date: '$timestamp' } };
        break;
      case 'day':
      default:
        dateFormat = { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } };
        break;
    }

    // 聚合查询 - 优先使用 pageName 作为显示名称
    const stats = await TrackingEvent.aggregate([
      { $match: match },
      {
        $addFields: {
          displayName: { $ifNull: ['$pageName', '$eventName'] } // 优先使用 pageName，没有则用 eventName
        }
      },
      {
        $group: {
          _id: {
            date: dateFormat,
            type: '$type',
            displayName: '$displayName',
            pageName: '$pageName',
            eventName: '$eventName'
          },
          count: { $sum: 1 },
          uniqueUsers: { $addToSet: '$userId' }
        }
      },
      {
        $project: {
          _id: 0,
          date: '$_id.date',
          type: '$_id.type',
          pageName: '$_id.pageName',
          eventName: '$_id.eventName',
          displayName: '$_id.displayName', // 用于显示的名称
          count: 1,
          uniqueUsers: { $size: '$uniqueUsers' }
        }
      },
      { $sort: { date: 1 } }
    ]);

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('获取统计数据失败:', error);
    res.status(500).json({
      success: false,
      message: '获取统计数据失败',
      error: error.message
    });
  }
});

/**
 * 获取热门页面
 * GET /api/tracking/popular-pages
 */
router.get('/popular-pages', async (req, res) => {
  try {
    const { startDate, endDate, limit = 10 } = req.query;
    
    const match = {
      type: 'page_view'
    };
    
    if (startDate || endDate) {
      match.timestamp = {};
      if (startDate) match.timestamp.$gte = new Date(startDate);
      if (endDate) match.timestamp.$lte = new Date(endDate);
    }

    const popularPages = await TrackingEvent.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$pageName',
          count: { $sum: 1 },
          uniqueUsers: { $addToSet: '$userId' }
        }
      },
      {
        $project: {
          _id: 0,
          pageName: '$_id',
          count: 1,
          uniqueUsers: { $size: '$uniqueUsers' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: parseInt(limit) }
    ]);

    res.json({
      success: true,
      data: popularPages
    });
  } catch (error) {
    console.error('获取热门页面失败:', error);
    res.status(500).json({
      success: false,
      message: '获取热门页面失败',
      error: error.message
    });
  }
});

/**
 * 获取事件列表
 * GET /api/tracking/events
 */
router.get('/events', async (req, res) => {
  try {
    const { 
      page = 1, 
      pageSize = 50, 
      type, 
      eventName,
      startDate, 
      endDate 
    } = req.query;
    
    const query = {};
    
    if (type) query.type = type;
    if (eventName) query.eventName = { $regex: eventName, $options: 'i' };
    
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) query.timestamp.$gte = new Date(startDate);
      if (endDate) query.timestamp.$lte = new Date(endDate);
    }

    const skip = (parseInt(page) - 1) * parseInt(pageSize);
    
    const [events, total] = await Promise.all([
      TrackingEvent.find(query)
        .sort({ timestamp: -1 })
        .skip(skip)
        .limit(parseInt(pageSize))
        .lean(),
      TrackingEvent.countDocuments(query)
    ]);

    res.json({
      success: true,
      data: events,
      pagination: {
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        total,
        totalPages: Math.ceil(total / parseInt(pageSize))
      }
    });
  } catch (error) {
    console.error('获取事件列表失败:', error);
    res.status(500).json({
      success: false,
      message: '获取事件列表失败',
      error: error.message
    });
  }
});

module.exports = router;

