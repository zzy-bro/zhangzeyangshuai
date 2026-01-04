/**
 * 检查所有用户集合
 */

require('dotenv').config();
const mongoose = require('mongoose');

async function checkAllCollections() {
  try {
    console.log('🔍 检查所有用户集合...\n');
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ 数据库连接成功\n');
    
    const db = mongoose.connection.db;
    
    // 获取所有集合
    const collections = await db.listCollections().toArray();
    console.log('📋 数据库中的所有集合:');
    collections.forEach((col, i) => {
      console.log(`   ${i + 1}. ${col.name}`);
    });
    console.log('');
    
    // 检查 users-ht 集合（User模型使用的集合）
    console.log('1️⃣ 检查 users-ht 集合:');
    const usersHtCollection = db.collection('users-ht');
    const usersHtCount = await usersHtCollection.countDocuments();
    console.log(`   文档数量: ${usersHtCount}`);
    
    if (usersHtCount > 0) {
      const usersHt = await usersHtCollection.find({}).limit(10).toArray();
      console.log('   用户列表:');
      usersHt.forEach((u, i) => {
        console.log(`     ${i + 1}. username: "${u.username}" (ID: ${u._id})`);
      });
    }
    console.log('');
    
    // 检查 users 集合（如果有）
    if (collections.some(c => c.name === 'users')) {
      console.log('2️⃣ 检查 users 集合:');
      const usersCollection = db.collection('users');
      const usersCount = await usersCollection.countDocuments();
      console.log(`   文档数量: ${usersCount}`);
      
      if (usersCount > 0) {
        const users = await usersCollection.find({}).limit(10).toArray();
        console.log('   用户列表:');
        users.forEach((u, i) => {
          console.log(`     ${i + 1}. username: "${u.username}" (ID: ${u._id})`);
        });
      }
      console.log('');
    }
    
    // 搜索 "qmp" 用户在所有集合中
    console.log('3️⃣ 在所有集合中搜索 "qmp" 用户:');
    for (const col of collections) {
      if (col.name.includes('user') || col.name.includes('User')) {
        const collection = db.collection(col.name);
        const qmpUser = await collection.findOne({ username: 'qmp' });
        if (qmpUser) {
          console.log(`   ✅ 在集合 "${col.name}" 中找到用户 "qmp"`);
          console.log(`      ID: ${qmpUser._id}`);
          console.log(`      状态: ${qmpUser.status || '未知'}`);
        }
      }
    }
    
    // 使用不区分大小写搜索
    console.log('\n4️⃣ 使用不区分大小写搜索 "qmp":');
    for (const col of collections) {
      if (col.name.includes('user') || col.name.includes('User')) {
        const collection = db.collection(col.name);
        const qmpUsers = await collection.find({
          username: { $regex: /^qmp$/i }
        }).toArray();
        if (qmpUsers.length > 0) {
          console.log(`   ✅ 在集合 "${col.name}" 中找到 ${qmpUsers.length} 个匹配用户:`);
          qmpUsers.forEach(u => {
            console.log(`      - username: "${u.username}" (ID: ${u._id})`);
          });
        }
      }
    }
    
    await mongoose.disconnect();
    console.log('\n✅ 检查完成');
  } catch (error) {
    console.error('❌ 错误:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

checkAllCollections();

