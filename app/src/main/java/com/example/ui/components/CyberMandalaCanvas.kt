package com.example.ui.components

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun CyberMandalaCanvas(
    modifier: Modifier = Modifier
) {
    val infiniteTransition = rememberInfiniteTransition(label = "mandala")
    val rotationSlow by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(28000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "rotationSlow"
    )
    val rotationFast by infiniteTransition.animateFloat(
        initialValue = 360f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(
            animation = tween(18000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "rotationFast"
    )

    Canvas(modifier = modifier.fillMaxSize()) {
        val center = Offset(size.width * 0.85f, size.height * 0.5f)
        val maxR = minOf(size.width, size.height) * 0.65f

        // Outer ambient glow circle
        drawCircle(
            color = Color(0x12E8B95C),
            radius = maxR,
            center = center,
            style = Stroke(width = 1.5f)
        )

        // Middle emerald ring rotating clockwise
        rotate(rotationSlow, pivot = center) {
            drawCircle(
                color = Color(0x2210B981),
                radius = maxR * 0.72f,
                center = center,
                style = Stroke(width = 1.2f)
            )

            val petCount = 12
            for (i in 0 until petCount) {
                val angle = (i * (360.0 / petCount)) * (Math.PI / 180.0)
                val nodeOffset = Offset(
                    (center.x + cos(angle) * (maxR * 0.72f)).toFloat(),
                    (center.y + sin(angle) * (maxR * 0.72f)).toFloat()
                )
                drawCircle(
                    color = Color(0x3310B981),
                    radius = 3.5f,
                    center = nodeOffset
                )
            }
        }

        // Inner amber mandala rotating counter-clockwise
        rotate(rotationFast, pivot = center) {
            drawCircle(
                color = Color(0x28E8B95C),
                radius = maxR * 0.45f,
                center = center,
                style = Stroke(width = 1.5f)
            )

            val innerPetCount = 8
            for (i in 0 until innerPetCount) {
                val angle = (i * (360.0 / innerPetCount)) * (Math.PI / 180.0)
                val p1 = Offset(
                    (center.x + cos(angle) * (maxR * 0.45f)).toFloat(),
                    (center.y + sin(angle) * (maxR * 0.45f)).toFloat()
                )
                val p2 = Offset(
                    (center.x + cos(angle + Math.PI / 8) * (maxR * 0.25f)).toFloat(),
                    (center.y + sin(angle + Math.PI / 8) * (maxR * 0.25f)).toFloat()
                )
                drawLine(
                    color = Color(0x20E8B95C),
                    start = p1,
                    end = p2,
                    strokeWidth = 1f
                )
                drawCircle(
                    color = Color(0x60E8B95C),
                    radius = 2.5f,
                    center = p1
                )
            }
        }

        // Center glowing nucleus
        drawCircle(
            color = Color(0x40E8B95C),
            radius = maxR * 0.12f,
            center = center
        )
        drawCircle(
            color = Color(0x80FCD34D),
            radius = maxR * 0.05f,
            center = center
        )
    }
}
