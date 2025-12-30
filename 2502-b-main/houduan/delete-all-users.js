// 删除数据库中的所有用户数据
require('dotenv').config();
const mongoose = require('mongoose');

// 导入User模型
require('./models/User');

async function deleteAllUsers() {
  try {
    // 连接数据库
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ 已连接到数据库\n');

    const User = mongoose.model('User');
    
    // 先查看有多少用户
    const userCount = await User.countDocuments();
    console.log(`📊 数据库中共有 ${userCount} 个用户\n`);
    
    if (userCount === 0) {
      console.log('  数据库中暂无用户数据，无需删除');
      await mongoose.connection.close();
      return;
    }
    
    // 显示所有用户信息
    const users = await User.find({}).select('-password');
    console.log('即将删除以下用户：');
    users.forEach((user, index) => {
      console.log(`${index + 1}. 用户名: ${user.username}, ID: ${user._id}`);
    });
    console.log('');
    
    // 删除所有用户
    const result = await User.deleteMany({});
    
    console.log(`✅ 成功删除 ${result.deletedCount} 个用户数据\n`);
    
    // 验证删除结果
    const remainingCount = await User.countDocuments();
    console.log(`📊 数据库中剩余用户数: ${remainingCount}`);
    
    // 关闭连接
    await mongoose.connection.close();
    console.log('\n✅ 已断开数据库连接');
  } catch (error) {
    console.error('❌ 错误:', error.message);
    process.exit(1);
  }
}

// 执行删除
deleteAllUsers();

