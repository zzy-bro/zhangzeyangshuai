// 查看数据库中的所有用户
require('dotenv').config();
const mongoose = require('mongoose');

// 导入User模型
require('./models/User');

async function viewUsers() {
  try {
    // 连接数据库
    console.log('正在连接数据库...');
    console.log('数据库地址:', process.env.MONGODB_URI ? process.env.MONGODB_URI.replace(/\/\/.*@/, '//***:***@') : '未配置');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ 已连接到数据库\n');

    const User = mongoose.model('User');
    
    // 查看所有用户
    const userCount = await User.countDocuments();
    console.log(`📊 数据库中共有 ${userCount} 个用户\n`);
    
    if (userCount === 0) {
      console.log('  数据库中暂无用户数据');
    } else {
      const users = await User.find({}).select('-password').sort({ createdAt: -1 });
      console.log('所有用户列表：');
      console.log('='.repeat(60));
      users.forEach((user, index) => {
        console.log(`${index + 1}. 用户名: "${user.username}"`);
        console.log(`   ID: ${user._id}`);
        console.log(`   状态: ${user.status}`);
        console.log(`   创建时间: ${user.createdAt}`);
        console.log('');
      });
      console.log('='.repeat(60));
    }
    
    // 关闭连接
    await mongoose.connection.close();
    console.log('\n✅ 已断开数据库连接');
  } catch (error) {
    console.error('❌ 错误:', error.message);
    console.error(error);
    process.exit(1);
  }
}

// 执行查看
viewUsers();
