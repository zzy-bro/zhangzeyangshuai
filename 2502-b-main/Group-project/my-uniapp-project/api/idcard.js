/**
 * 身份证实名认证API
 */
import { post } from '@/utils/request.js';

/**
 * 身份证实名认证（不需要登录）
 * @param {String} name 姓名
 * @param {String} idNumber 身份证号
 */
export function verifyIdCard(name, idNumber) {
  return post('/idcard/verify', {
    name: name.trim(),
    idNumber: idNumber.trim().toUpperCase(),
  }, false); // false表示不需要认证
}

