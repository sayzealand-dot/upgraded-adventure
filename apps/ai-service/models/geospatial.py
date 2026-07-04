from sqlalchemy import Column, String, Text, Float, JSON, Enum as SAEnum, DateTime, ForeignKey
from models.base import Base, TimestampMixin


class GeocodingModel(TimestampMixin, Base):
    query = Column(String(500))
    formatted_address = Column(Text)
    latitude = Column(Float)
    longitude = Column(Float)
    accuracy = Column(Float)
    place_id = Column(String(200), nullable=True)
    region = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    country = Column(String(100), default="Somalia")
    bounding_box = Column(JSON, nullable=True)
    components = Column(JSON, default=dict)
    geocoding_provider = Column(String(50))
    source = Column(String(100), nullable=True)


class HeatmapModel(TimestampMixin, Base):
    name = Column(String(200))
    heatmap_type = Column(String(100))
    region = Column(String(100), nullable=True)
    data_points = Column(JSON, default=list)
    grid_data = Column(JSON, default=dict)
    min_intensity = Column(Float)
    max_intensity = Column(Float)
    boundaries = Column(JSON, default=dict)
    time_period = Column(JSON, default=dict)
    parameters = Column(JSON, default=dict)
    layer_config = Column(JSON, default=dict)


class GeofenceModel(TimestampMixin, Base):
    name = Column(String(200))
    description = Column(Text, nullable=True)
    geometry_type = Column(String(50))
    coordinates = Column(JSON)
    region = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    risk_level = Column(String(50), nullable=True)
    is_active = Column(SAEnum(Severity), default=True)
    rules = Column(JSON, default=dict)
    related_incidents = Column(JSON, default=list)


class ClusterModel(TimestampMixin, Base):
    cluster_type = Column(String(100))
    region = Column(String(100), nullable=True)
    centroid_lat = Column(Float)
    centroid_lng = Column(Float)
    radius = Column(Float)
    density = Column(Float)
    point_count = Column(SAEnum(Severity))
    points = Column(JSON, default=list)
    severity = Column(String(50), nullable=True)
    trend = Column(String(20), default="stable")
    time_bounds = Column(JSON, default=dict)
    metadata_json = Column(JSON, default=dict)
