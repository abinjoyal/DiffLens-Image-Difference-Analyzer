import cv2
import numpy as np
from skimage.metrics import structural_similarity
from app.schemas.difference_schema import (
    CoordinateBox,
    DifferenceItem,
    ImageAnalysisResponse,
    NormalizedCoordinates,
)


class ComparisonService:
    @staticmethod
    def align_images(img1, img2):
        height, width, _ = img1.shape
        resized = cv2.resize(img2, (width, height))
        full_mask = np.full((height, width), 255, dtype=np.uint8)

        gray1 = cv2.cvtColor(img1, cv2.COLOR_BGR2GRAY)
        gray2 = cv2.cvtColor(img2, cv2.COLOR_BGR2GRAY)

        orb = cv2.ORB_create(5000)
        keypoints1, descriptors1 = orb.detectAndCompute(gray1, None)
        keypoints2, descriptors2 = orb.detectAndCompute(gray2, None)

        if descriptors1 is None or descriptors2 is None:
            return resized, full_mask

        matcher = cv2.DescriptorMatcher_create(cv2.DESCRIPTOR_MATCHER_BRUTEFORCE_HAMMING)
        matches = matcher.match(descriptors1, descriptors2, None)
        matches = sorted(matches, key=lambda x: x.distance)
        matches = matches[: int(len(matches) * 0.15)]

        if len(matches) < 10:
            return resized, full_mask

        points1 = np.array([keypoints1[m.queryIdx].pt for m in matches], dtype=np.float32)
        points2 = np.array([keypoints2[m.trainIdx].pt for m in matches], dtype=np.float32)

        # Rigid/similarity transform (scale, rotation, translation) without perspective skew
        m, _ = cv2.estimateAffinePartial2D(points2, points1, method=cv2.RANSAC)
        if m is None:
            return resized, full_mask

        img2_aligned = cv2.warpAffine(img2, m, (width, height))
        ones_mask = np.full((img2.shape[0], img2.shape[1]), 255, dtype=np.uint8)
        valid_mask = cv2.warpAffine(ones_mask, m, (width, height))
        valid_mask = cv2.erode(valid_mask, np.ones((11, 11), np.uint8), iterations=1)

        # Keep whichever alignment yields higher global SSIM so already-aligned images aren't skewed
        score_resized = structural_similarity(gray1, cv2.cvtColor(resized, cv2.COLOR_BGR2GRAY))
        score_warped = structural_similarity(gray1, cv2.cvtColor(img2_aligned, cv2.COLOR_BGR2GRAY))

        if score_resized >= score_warped:
            return resized, full_mask

        return img2_aligned, valid_mask

    @staticmethod
    def _box_iou(a, b) -> float:
        ax1, ay1, aw, ah = a
        bx1, by1, bw, bh = b
        ax2, ay2 = ax1 + aw, ay1 + ah
        bx2, by2 = bx1 + bw, by1 + bh

        ix1, iy1 = max(ax1, bx1), max(ay1, by1)
        ix2, iy2 = min(ax2, bx2), min(ay2, by2)
        if ix2 <= ix1 or iy2 <= iy1:
            return 0.0

        inter = float((ix2 - ix1) * (iy2 - iy1))
        union = float(aw * ah + bw * bh - inter)
        return inter / union if union > 0 else 0.0

    @staticmethod
    def _merge_nearby_boxes(boxes, pad: int = 12):
        """Merge overlapping or closely adjacent bounding boxes into union boxes."""
        if not boxes:
            return []

        merged = [list(b) for b in boxes]
        changed = True
        while changed:
            changed = False
            next_boxes = []
            used = [False] * len(merged)

            for i in range(len(merged)):
                if used[i]:
                    continue
                x1, y1, w1, h1 = merged[i]
                ex1, ey1, ex2, ey2 = x1 - pad, y1 - pad, x1 + w1 + pad, y1 + h1 + pad

                for j in range(i + 1, len(merged)):
                    if used[j]:
                        continue
                    x2, y2, w2, h2 = merged[j]
                    # Check if expanded box i overlaps box j
                    if not (ex2 < x2 or x2 + w2 < ex1 or ey2 < y2 or y2 + h2 < ey1):
                        nx1 = min(x1, x2)
                        ny1 = min(y1, y2)
                        nx2 = max(x1 + w1, x2 + w2)
                        ny2 = max(y1 + h1, y2 + h2)
                        x1, y1, w1, h1 = nx1, ny1, nx2 - nx1, ny2 - ny1
                        ex1, ey1, ex2, ey2 = x1 - pad, y1 - pad, x1 + w1 + pad, y1 + h1 + pad
                        used[j] = True
                        changed = True

                used[i] = True
                next_boxes.append((x1, y1, w1, h1))
            merged = next_boxes

        return merged

    @staticmethod
    def _non_max_suppression(candidates, iou_threshold: float = 0.35):
        """Suppress overlapping duplicate detections, keeping highest-confidence boxes."""
        if not candidates:
            return []

        ordered = sorted(candidates, key=lambda c: c["confidence_score"], reverse=True)
        kept = []
        for cand in ordered:
            if all(
                ComparisonService._box_iou(cand["box"], prev["box"]) < iou_threshold
                for prev in kept
            ):
                kept.append(cand)
        return kept

    @staticmethod
    def _validate_candidate(img1, img2, box):
        """
        Independently verify a candidate difference against both images.
        Combines local SSIM, perceptual Lab color delta, and changed-pixel density
        to reject minor lighting, shadow, compression, or anti-aliasing artifacts.
        """
        img_h, img_w = img1.shape[:2]
        x, y, w, h = box
        pad = 4
        rx1 = max(0, x - pad)
        ry1 = max(0, y - pad)
        rx2 = min(img_w, x + w + pad)
        ry2 = min(img_h, y + h + pad)

        roi1 = img1[ry1:ry2, rx1:rx2]
        roi2 = img2[ry1:ry2, rx1:rx2]
        if roi1.size == 0 or roi2.size == 0:
            return False, 0.0, ""

        roi1_blur = cv2.GaussianBlur(roi1, (3, 3), 0)
        roi2_blur = cv2.GaussianBlur(roi2, (3, 3), 0)

        # Perceptual Lab color difference
        lab1 = cv2.cvtColor(roi1_blur, cv2.COLOR_BGR2LAB).astype(np.float32)
        lab2 = cv2.cvtColor(roi2_blur, cv2.COLOR_BGR2LAB).astype(np.float32)
        lab_dist = np.linalg.norm(lab1 - lab2, axis=2)
        p95_lab = float(np.percentile(lab_dist, 95))
        changed_ratio = float(np.mean(lab_dist > 20.0))

        # Local SSIM (window must fit inside ROI)
        gray1 = cv2.cvtColor(roi1_blur, cv2.COLOR_BGR2GRAY)
        gray2 = cv2.cvtColor(roi2_blur, cv2.COLOR_BGR2GRAY)
        min_dim = min(gray1.shape[0], gray1.shape[1])
        win_size = min(7, min_dim if min_dim % 2 == 1 else min_dim - 1)
        if win_size >= 3:
            local_ssim = float(structural_similarity(gray1, gray2, win_size=win_size))
        else:
            local_ssim = 1.0 - float(np.mean(np.abs(gray1.astype(np.float32) - gray2.astype(np.float32))) / 255.0)

        # Reject minor anti-aliasing, compression, or faint shadow drift
        if changed_ratio < 0.06 and p95_lab < 22.0:
            return False, 0.0, ""
        if local_ssim > 0.88 and p95_lab < 28.0:
            return False, 0.0, ""

        structural_signal = max(0.0, 1.0 - local_ssim) * 100.0
        color_signal = min(100.0, (p95_lab / 80.0) * 100.0)
        density_signal = min(100.0, changed_ratio * 180.0)
        confidence_score = round(
            float(np.clip(0.45 * structural_signal + 0.35 * color_signal + 0.20 * density_signal, 55.0, 99.5)),
            2,
        )

        description = (
            f"Verified object-level difference (local SSIM: {local_ssim:.2f}, "
            f"changed area: {changed_ratio * 100:.0f}%)"
        )
        return True, confidence_score, description

    @staticmethod
    def _build_coordinate_box(x: int, y: int, w: int, h: int, img_w: int, img_h: int) -> CoordinateBox:
        return CoordinateBox(
            x=x,
            y=y,
            width=w,
            height=h,
            normalized=NormalizedCoordinates(
                x=round(x / img_w, 6),
                y=round(y / img_h, 6),
                width=round(w / img_w, 6),
                height=round(h / img_h, 6),
            ),
        )

    @staticmethod
    def compare_images(
        image1_bytes: bytes,
        image2_bytes: bytes,
        expected_count: int = 3,
    ) -> ImageAnalysisResponse:
        nparr1 = np.frombuffer(image1_bytes, np.uint8)
        nparr2 = np.frombuffer(image2_bytes, np.uint8)

        img1 = cv2.imdecode(nparr1, cv2.IMREAD_COLOR)
        img2_raw = cv2.imdecode(nparr2, cv2.IMREAD_COLOR)

        if img1 is None or img2_raw is None:
            raise ValueError("Could not decode one or both images")

        img1_h, img1_w = img1.shape[:2]
        img2_raw_h, img2_raw_w = img2_raw.shape[:2]

        # Ensure identical dimensions and align without perspective distortion
        img2, valid_mask = ComparisonService.align_images(img1, img2_raw)

        gray1 = cv2.cvtColor(img1, cv2.COLOR_BGR2GRAY)
        gray2 = cv2.cvtColor(img2, cv2.COLOR_BGR2GRAY)

        gray1_blur = cv2.GaussianBlur(gray1, (5, 5), 0)
        gray2_blur = cv2.GaussianBlur(gray2, (5, 5), 0)

        (_, diff) = structural_similarity(gray1_blur, gray2_blur, full=True)
        diff = ((diff + 1) / 2 * 255).astype("uint8")

        _, thresh = cv2.threshold(diff, 200, 255, cv2.THRESH_BINARY_INV)
        thresh[valid_mask == 0] = 0

        kernel = np.ones((7, 7), np.uint8)
        dilated = cv2.dilate(thresh, kernel, iterations=2)
        contours, _ = cv2.findContours(dilated, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

        img_area = img1_h * img1_w
        min_contour_area = max(400, int(img_area * 0.0005))

        raw_boxes = [
            cv2.boundingRect(c)
            for c in contours
            if cv2.contourArea(c) >= min_contour_area
        ]
        merged_boxes = ComparisonService._merge_nearby_boxes(raw_boxes, pad=12)

        validated_candidates = []
        for box in merged_boxes:
            is_valid, conf_score, description = ComparisonService._validate_candidate(img1, img2, box)
            if is_valid:
                validated_candidates.append(
                    {
                        "box": box,
                        "confidence_score": conf_score,
                        "description": description,
                    }
                )

        deduped = ComparisonService._non_max_suppression(validated_candidates, iou_threshold=0.35)
        # Sort top-to-bottom, left-to-right for stable numbering (1, 2, 3...)
        deduped.sort(key=lambda c: (c["box"][1], c["box"][0]))

        scale_to_raw_x = img2_raw_w / img1_w
        scale_to_raw_y = img2_raw_h / img1_h

        differences = []
        for idx, item in enumerate(deduped, start=1):
            x, y, w, h = (int(v) for v in item["box"])
            comp_x = int(round(x * scale_to_raw_x))
            comp_y = int(round(y * scale_to_raw_y))
            comp_w = int(round(w * scale_to_raw_x))
            comp_h = int(round(h * scale_to_raw_y))

            differences.append(
                DifferenceItem(
                    id=idx,
                    difference_id=idx,
                    type="changed",
                    label="Object-level difference",
                    description=item["description"],
                    x=comp_x,
                    y=comp_y,
                    width=comp_w,
                    height=comp_h,
                    original_coordinates=ComparisonService._build_coordinate_box(x, y, w, h, img1_w, img1_h),
                    comparison_coordinates=ComparisonService._build_coordinate_box(
                        comp_x, comp_y, comp_w, comp_h, img2_raw_w, img2_raw_h
                    ),
                    confidence=item["confidence_score"],
                    confidence_score=item["confidence_score"],
                    validation_status="verified",
                )
            )

        validated_count = len(differences)
        needs_manual_review = validated_count != expected_count
        review_reason = (
            f"Expected {expected_count} differences, but detected {validated_count} validated difference(s)."
            if needs_manual_review
            else None
        )

        return ImageAnalysisResponse(
            expected_differences=expected_count,
            total_differences=expected_count,
            validated_differences=validated_count,
            needs_manual_review=needs_manual_review,
            review_reason=review_reason,
            differences=differences,
        )
