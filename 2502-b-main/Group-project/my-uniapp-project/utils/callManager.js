/**
 * WebRTC 通话管理模块
 * 用于处理语音和视频通话
 */

import {
  initiateCall,
  acceptCall,
  rejectCall,
  endCall,
  sendCallOffer,
  sendCallAnswer,
  sendIceCandidate,
  onCallStatusChange,
  getSocketInstance
} from './socket.js'

// STUN 服务器配置（使用免费的公共服务器）
const STUN_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
}

class CallManager {
  constructor() {
    this.localStream = null
    this.remoteStream = null
    this.peerConnection = null
    this.currentCallId = null
    this.currentCallType = null
    this.isCaller = false
    this.callStatusChangeHandler = null
    this.localVideoElement = null
    this.remoteVideoElement = null
    this.currentToUserId = null
  }

  /**
   * 初始化通话管理器
   */
  init() {
    // 监听通话状态变化
    this.callStatusChangeHandler = onCallStatusChange((data) => {
      this.handleCallStatusChange(data)
    })
  }

  /**
   * 清理资源
   */
  cleanup() {
    if (this.callStatusChangeHandler) {
      this.callStatusChangeHandler()
      this.callStatusChangeHandler = null
    }
    this.endCall()
  }

  /**
   * 发起通话
   * @param {string} toUserId - 接收者用户ID
   * @param {string} callType - 'audio' | 'video'
   * @param {HTMLElement} localVideo - 本地视频元素
   * @param {HTMLElement} remoteVideo - 远程视频元素
   */
  async startCall(toUserId, callType = 'video', localVideo = null, remoteVideo = null) {
    try {
      this.localVideoElement = localVideo
      this.remoteVideoElement = remoteVideo
      this.currentCallType = callType
      this.isCaller = true
      this.currentToUserId = toUserId

      // 获取本地媒体流
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'video'
      })

      // 显示本地视频
      if (this.localVideoElement && this.localStream) {
        this.localVideoElement.srcObject = this.localStream
        this.localVideoElement.play().catch(err => {
          console.warn('播放本地视频失败:', err)
        })
      }

      // 创建 RTCPeerConnection
      this.peerConnection = new RTCPeerConnection(STUN_SERVERS)

      // 添加本地流到 peer connection
      this.localStream.getTracks().forEach(track => {
        this.peerConnection.addTrack(track, this.localStream)
      })

      // 监听远程流
      this.peerConnection.ontrack = (event) => {
        console.log('✅ 收到远程流')
        this.remoteStream = event.streams[0]
        if (this.remoteVideoElement && this.remoteStream) {
          this.remoteVideoElement.srcObject = this.remoteStream
          this.remoteVideoElement.play().catch(err => {
            console.warn('播放远程视频失败:', err)
          })
        }
      }

      // 监听 ICE 候选
      this.peerConnection.onicecandidate = (event) => {
        if (event.candidate && this.currentCallId && this.currentToUserId) {
          sendIceCandidate(this.currentCallId, event.candidate, this.currentToUserId)
        }
      }

      // 监听连接状态
      this.peerConnection.onconnectionstatechange = () => {
        console.log('📡 连接状态:', this.peerConnection.connectionState)
        if (this.peerConnection.connectionState === 'failed') {
          console.error('❌ WebRTC 连接失败')
        }
      }

      // 发起通话信令
      const callData = await initiateCall(toUserId, callType, {
        name: '用户'
      })

      this.currentCallId = callData.callId

      // 创建 offer
      const offer = await this.peerConnection.createOffer()
      await this.peerConnection.setLocalDescription(offer)
      sendCallOffer(this.currentCallId, offer, toUserId)

      return callData
    } catch (error) {
      console.error('❌ 发起通话失败:', error)
      this.cleanupMedia()
      throw error
    }
  }

  /**
   * 接听来电
   * @param {string} callId - 通话ID
   * @param {string} fromUserId - 主叫方用户ID
   * @param {string} callType - 通话类型
   * @param {HTMLElement} localVideo - 本地视频元素
   * @param {HTMLElement} remoteVideo - 远程视频元素
   */
  async answerCall(callId, fromUserId, callType, localVideo = null, remoteVideo = null) {
    try {
      this.currentCallId = callId
      this.currentCallType = callType
      this.isCaller = false
      this.localVideoElement = localVideo
      this.remoteVideoElement = remoteVideo
      this.currentToUserId = fromUserId

      // 获取本地媒体流
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'video'
      })

      // 显示本地视频
      if (this.localVideoElement && this.localStream) {
        this.localVideoElement.srcObject = this.localStream
        this.localVideoElement.play().catch(err => {
          console.warn('播放本地视频失败:', err)
        })
      }

      // 创建 RTCPeerConnection
      this.peerConnection = new RTCPeerConnection(STUN_SERVERS)

      // 添加本地流
      this.localStream.getTracks().forEach(track => {
        this.peerConnection.addTrack(track, this.localStream)
      })

      // 监听远程流
      this.peerConnection.ontrack = (event) => {
        console.log('✅ 收到远程流')
        this.remoteStream = event.streams[0]
        if (this.remoteVideoElement && this.remoteStream) {
          this.remoteVideoElement.srcObject = this.remoteStream
          this.remoteVideoElement.play().catch(err => {
            console.warn('播放远程视频失败:', err)
          })
        }
      }

      // 监听 ICE 候选
      this.peerConnection.onicecandidate = (event) => {
        if (event.candidate && this.currentCallId && this.currentToUserId) {
          sendIceCandidate(this.currentCallId, event.candidate, this.currentToUserId)
        }
      }

      // 接听通话
      acceptCall(callId)
    } catch (error) {
      console.error('❌ 接听通话失败:', error)
      this.cleanupMedia()
      rejectCall(callId)
      throw error
    }
  }

  /**
   * 处理通话状态变化
   */
  handleCallStatusChange(data) {
    const { type, callId, offer, answer, candidate, fromUserId } = data

    if (callId !== this.currentCallId) {
      return
    }

    switch (type) {
      case 'offer':
        this.handleOffer(offer, fromUserId || data.toUserId)
        break
      case 'answer':
        this.handleAnswer(answer)
        break
      case 'ice-candidate':
        this.handleIceCandidate(candidate)
        break
      case 'rejected':
      case 'ended':
        this.endCall()
        break
    }
  }

  /**
   * 处理收到的 offer
   */
  async handleOffer(offer, fromUserId) {
    if (!this.peerConnection) {
      return
    }

    try {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer))
      const answer = await this.peerConnection.createAnswer()
      await this.peerConnection.setLocalDescription(answer)
      sendCallAnswer(this.currentCallId, answer, fromUserId)
    } catch (error) {
      console.error('❌ 处理 offer 失败:', error)
    }
  }

  /**
   * 处理收到的 answer
   */
  async handleAnswer(answer) {
    if (!this.peerConnection) {
      return
    }

    try {
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer))
    } catch (error) {
      console.error('❌ 处理 answer 失败:', error)
    }
  }

  /**
   * 处理收到的 ICE 候选
   */
  async handleIceCandidate(candidate) {
    if (!this.peerConnection) {
      return
    }

    try {
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
    } catch (error) {
      console.error('❌ 添加 ICE 候选失败:', error)
    }
  }

  /**
   * 挂断通话
   */
  endCall() {
    if (this.currentCallId) {
      endCall(this.currentCallId)
    }
    this.cleanupMedia()
  }

  /**
   * 清理媒体资源
   */
  cleanupMedia() {
    // 停止本地流
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop())
      this.localStream = null
    }

    // 清理视频元素
    if (this.localVideoElement) {
      this.localVideoElement.srcObject = null
    }
    if (this.remoteVideoElement) {
      this.remoteVideoElement.srcObject = null
    }

    // 关闭 peer connection
    if (this.peerConnection) {
      this.peerConnection.close()
      this.peerConnection = null
    }

    this.currentCallId = null
    this.currentCallType = null
    this.isCaller = false
    this.currentToUserId = null
  }

  /**
   * 切换摄像头（仅视频通话）
   */
  async switchCamera() {
    if (this.currentCallType !== 'video' || !this.localStream) {
      return
    }

    try {
      const videoTrack = this.localStream.getVideoTracks()[0]
      if (!videoTrack) {
        return
      }

      const constraints = videoTrack.getConstraints()
      const facingMode = constraints.facingMode === 'user' ? 'environment' : 'user'

      await videoTrack.applyConstraints({ facingMode })
    } catch (error) {
      console.error('❌ 切换摄像头失败:', error)
    }
  }

  /**
   * 切换静音
   */
  toggleMute() {
    if (!this.localStream) {
      return false
    }

    const audioTrack = this.localStream.getAudioTracks()[0]
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled
      return audioTrack.enabled
    }
    return false
  }

  /**
   * 切换摄像头开关（仅视频通话）
   */
  toggleVideo() {
    if (this.currentCallType !== 'video' || !this.localStream) {
      return false
    }

    const videoTrack = this.localStream.getVideoTracks()[0]
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled
      return videoTrack.enabled
    }
    return false
  }
}

// 导出单例
let callManagerInstance = null

export function getCallManager() {
  if (!callManagerInstance) {
    callManagerInstance = new CallManager()
    callManagerInstance.init()
  }
  return callManagerInstance
}

export default getCallManager

