/**
 * 声音提醒模块
 * 使用 Web Audio API 生成提示音
 */

let audioContext = null
let isPlaying = false
let oscillatorNode = null
let intervalId = null

function getAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)()
    }
    return audioContext
}

/**
 * 播放单次蜂鸣
 */
function playBeep(frequency = 880, duration = 200) {
    const ctx = getAudioContext()
    const oscillator = ctx.createOscillator()
    const gainNode = ctx.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(ctx.destination)

    oscillator.type = 'sine'
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime)

    gainNode.gain.setValueAtTime(0.6, ctx.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration / 1000)

    oscillator.start(ctx.currentTime)
    oscillator.stop(ctx.currentTime + duration / 1000)
}

/**
 * 播放成功提示音（连续蜂鸣）
 */
export function playSuccessSound() {
    if (isPlaying) return
    isPlaying = true

    // 播放一段欢快的连续蜂鸣
    const pattern = [
        { freq: 523, dur: 150 },  // C5
        { freq: 659, dur: 150 },  // E5
        { freq: 784, dur: 150 },  // G5
        { freq: 1047, dur: 300 }, // C6
        { freq: 784, dur: 150 },  // G5
        { freq: 1047, dur: 400 }, // C6
    ]

    let delay = 0
    pattern.forEach(({ freq, dur }) => {
        setTimeout(() => playBeep(freq, dur), delay)
        delay += dur + 50
    })

    // 重复播放
    const totalDuration = delay
    intervalId = setInterval(() => {
        let d = 0
        pattern.forEach(({ freq, dur }) => {
            setTimeout(() => {
                if (isPlaying) playBeep(freq, dur)
            }, d)
            d += dur + 50
        })
    }, totalDuration + 500)
}

/**
 * 停止声音
 */
export function stopSound() {
    isPlaying = false
    if (intervalId) {
        clearInterval(intervalId)
        intervalId = null
    }
}
