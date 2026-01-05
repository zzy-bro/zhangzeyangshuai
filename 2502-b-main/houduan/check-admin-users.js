/**
 * 检查管理员用户（users-ht 集合）
 * 用于调试登录问题
 */

require('dotenv').config();
const mongoose = require('mongoose');

// 连接 MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/your-database';

async function checkAdminUsers() {
  try {
    console.log('🔌 正在连接 MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB 连接成功\n');

    // 获取 users-ht 集合
    const db = mongoose.connection.db;
    const collection = db.collection('users-ht');

    // 统计用户数量
    const count = await collection.countDocuments();
    console.log(`📊 users-ht 集合中的用户总数: ${count}\n`);

    if (count === 0) {
      console.log('⚠️ 警告：users-ht 集合中没有用户！');
      console.log('💡 建议：请先通过注册接口创建管理员用户\n');
      return;
    }

    // 列出所有用户（不显示密码）
    console.log('📋 所有管理员用户列表：');
    console.log('='.repeat(60));
    
    const users = await collection.find({}).toArray();
    users.forEach((user, index) => {
      console.log(`\n用户 ${index + 1}:`);
      console.log(`  ID: ${user._id}`);
      console.log(`  用户名: ${user.username}`);
      console.log(`  邮箱: ${user.email || '(未设置)'}`);
      console.log(`  状态: ${user.status || 'active'}`);
      console.log(`  创建时间: ${user.createdAt || '(未知)'}`);
      console.log(`  最后登录: ${user.lastLogin || '(从未登录)'}`);
    });

    console.log('\n' + '='.repeat(60));

    // 检查特定用户（如果提供了用户名）
    const testUsername = process.argv[2];
    if (testUsername) {
      console.log(`\n🔍 查找用户: "${testUsername}"`);
      
      // 精确匹配
      const exactUser = await collection.findOne({ username: testUsername });
      if (exactUser) {
        console.log('✅ 精确匹配找到用户');
        console.log(`  用户名: ${exactUser.username}`);
        console.log(`  状态: ${exactUser.status}`);
        console.log(`  有密码: ${!!exactUser.password}`);
      } else {
        console.log('❌ 精确匹配未找到用户');
        
        // 尝试不区分大小写
        const regexUser = await collection.findOne({
          username: { $regex: new RegExp(`^${testUsername.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        });
        
        if (regexUser) {
          console.log('✅ 不区分大小写匹配找到用户');
          console.log(`  用户名: ${regexUser.username}`);
          console.log(`  状态: ${regexUser.status}`);
        } else {
          console.log('❌ 不区分大小写匹配也未找到用户');
        }
      }
    }

  } catch (error) {
    console.error('❌ 错误:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 MongoDB 连接已关闭');
  }
}

// 运行检查
checkAdminUsers();

