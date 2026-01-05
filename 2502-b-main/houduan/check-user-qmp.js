/**
 * 检查用户 "qmp" 在哪个集合中
 */

require('dotenv').config();
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/your-database';

async function checkUserQmp() {
  try {
    console.log('🔌 正在连接 MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB 连接成功\n');

    const db = mongoose.connection.db;
    
    // 检查 users 集合
    console.log('🔍 检查 users 集合...');
    const usersCollection = db.collection('users');
    const userInUsers = await usersCollection.findOne({ username: 'qmp' });
    
    if (userInUsers) {
      console.log('✅ 在 users 集合中找到用户 "qmp":');
      console.log(`  ID: ${userInUsers._id}`);
      console.log(`  用户名: ${userInUsers.username}`);
      console.log(`  邮箱: ${userInUsers.email || '(未设置)'}`);
      console.log(`  状态: ${userInUsers.status || 'active'}`);
    } else {
      console.log('❌ users 集合中未找到用户 "qmp"');
      
      // 尝试不区分大小写
      const userCaseInsensitive = await usersCollection.findOne({
        username: { $regex: /^qmp$/i }
      });
      if (userCaseInsensitive) {
        console.log('✅ 不区分大小写匹配找到用户:');
        console.log(`  用户名: ${userCaseInsensitive.username}`);
      }
    }
    
    console.log('\n🔍 检查 users-ht 集合...');
    const usersHtCollection = db.collection('users-ht');
    const userInUsersHt = await usersHtCollection.findOne({ username: 'qmp' });
    
    if (userInUsersHt) {
      console.log('✅ 在 users-ht 集合中找到用户 "qmp":');
      console.log(`  ID: ${userInUsersHt._id}`);
      console.log(`  用户名: ${userInUsersHt.username}`);
    } else {
      console.log('❌ users-ht 集合中未找到用户 "qmp"');
    }
    
    console.log('\n💡 建议：');
    if (userInUsers && !userInUsersHt) {
      console.log('  用户 "qmp" 存在于 users 集合（普通用户），但不存在于 users-ht 集合（管理员用户）');
      console.log('  解决方案：');
      console.log('  1. 在管理员系统中注册新账号');
      console.log('  2. 或者修改后端代码，允许管理员登录接口也查询 users 集合');
    } else if (!userInUsers && !userInUsersHt) {
      console.log('  用户 "qmp" 在两个集合中都不存在');
      console.log('  解决方案：先注册账号');
    }

  } catch (error) {
    console.error('❌ 错误:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 MongoDB 连接已关闭');
  }
}

checkUserQmp();

