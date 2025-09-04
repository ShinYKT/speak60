const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function testConnection() {
  try {
    // データベースへの簡単なクエリを実行して接続をテスト
    const users = await prisma.user.findMany({ take: 1 });
    console.log('データベース接続テスト成功!');
    console.log('最初の1件のユーザー:', users);
  } catch (error) {
    console.error('データベース接続テスト失敗:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testConnection();