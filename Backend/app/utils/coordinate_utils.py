from app.schemas.difference_schema import Coordinate

class CoordinateUtils:
    @staticmethod
    def scale_coordinate(coord: Coordinate, original_size: tuple[int, int], target_size: tuple[int, int]) -> Coordinate:
        """
        Scales coordinates from original image resolution to the frontend display resolution.
        
        Args:
            coord: The original bounding box Coordinate
            original_size: (width, height) of the backend image
            target_size: (width, height) of the frontend image view
        """
        orig_w, orig_h = original_size
        target_w, target_h = target_size

        # Calculate scale factors
        scale_x = target_w / orig_w
        scale_y = target_h / orig_h

        # Apply scaling
        return Coordinate(
            x=int(coord.x * scale_x),
            y=int(coord.y * scale_y),
            width=int(coord.width * scale_x),
            height=int(coord.height * scale_y)
        )
