from django.db import models

class Report(models.Model):
    farm = models.ForeignKey("farms.Farm", on_delete=models.CASCADE, related_name="reports")
    
    # VLLM Generated Content
    current_situation = models.TextField()
    recommended_actions = models.TextField()
    summary_report = models.TextField()
    three_line_summary = models.TextField()
    risk_level = models.FloatField(default=0.0)
    time_stamp = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Report for {self.farm} on {self.created_at}"

class ReportLog(models.Model):
    """
    리포트 근거 로그 연결(권장)
    - log_type: farm/robot
    - log_id: 해당 로그 테이블의 PK
    """
    report = models.ForeignKey(Report, on_delete=models.CASCADE, related_name="logs")
    log_type = models.CharField(max_length=10, choices=(("farm", "farm"), ("robot", "robot")))
    log_id = models.IntegerField()

    class Meta:
        indexes = [
            models.Index(fields=["report"]),
            models.Index(fields=["log_type", "log_id"]),
        ]